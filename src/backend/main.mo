import Time "mo:core/Time";
import Map "mo:core/Map";
import List "mo:core/List";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";

import Storage "blob-storage/Storage";
import OutCall "http-outcalls/outcall";
import MixinStorage "blob-storage/Mixin";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  include MixinStorage();

  type MediaType = { #photo; #video };

  type MediaTool = {
    #backgroundRemoval;
    #objectRemoval;
    #watermarkRemoval;
    #logoRemoval;
    #textToImage;
    #videoGeneration;
  };

  public type UserProfile = {
    displayName : Text;
    avatarUrl : Text;
    bio : Text;
  };

  public type MediaItem = {
    title : Text;
    mediaType : MediaType;
    outputUrl : Text;
    outputBlob : ?Storage.ExternalBlob;
    toolUsed : MediaTool;
    created : Time.Time;
    isPublic : Bool;
  };

  module MediaItem {
    public func compare(mediaItem1 : MediaItem, mediaItem2 : MediaItem) : Order.Order {
      Text.compare(mediaItem1.title, mediaItem2.title);
    };

    public func compareByCreated(mediaItem1 : MediaItem, mediaItem2 : MediaItem) : Order.Order {
      if (mediaItem1.created < mediaItem2.created) { #less } else if (mediaItem1.created > mediaItem2.created) { #greater } else {
        #equal;
      };
    };
  };

  type UserId = Principal;

  type MediaItemInput = {
    title : Text;
    mediaType : MediaType;
    outputUrl : Text;
    outputBlob : ?Storage.ExternalBlob;
    toolUsed : MediaTool;
    isPublic : Bool;
  };

  let mediaItems = Map.empty<Principal, List.List<MediaItem>>();
  let mediaItemsPublic = Map.empty<Text, Map.Map<Principal, List.List<MediaItem>>>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ── HTTP Proxy Functions (bypass browser CORS) ──────────────────────────────

  // Proxy for Remove.bg background removal
  public shared func proxyRemoveBg(imageBase64 : Text, apiKey : Text) : async Text {
    let body = "{\"image_file_b64\":\"" # imageBase64 # "\",\"size\":\"auto\"}";
    try {
      let result = await OutCall.httpPostRequest(
        "https://api.remove.bg/v1.0/removebg",
        [
          { name = "X-Api-Key"; value = apiKey },
          { name = "Accept"; value = "application/json" },
          { name = "Content-Type"; value = "application/json" },
        ],
        body,
        transform,
      );
      result;
    } catch (e) {
      "ERROR:HTTP request failed - " # e.message();
    };
  };

  // Proxy for creating a Replicate prediction
  public shared func proxyReplicateCreate(version : Text, inputJson : Text, apiKey : Text) : async Text {
    let body = "{\"version\":\"" # version # "\",\"input\":" # inputJson # "}";
    try {
      let result = await OutCall.httpPostRequest(
        "https://api.replicate.com/v1/predictions",
        [
          { name = "Authorization"; value = "Token " # apiKey },
          { name = "Content-Type"; value = "application/json" },
        ],
        body,
        transform,
      );
      result;
    } catch (e) {
      "ERROR:HTTP request failed - " # e.message();
    };
  };

  // Proxy for polling a Replicate prediction
  public shared func proxyReplicatePoll(predictionId : Text, apiKey : Text) : async Text {
    try {
      let result = await OutCall.httpGetRequest(
        "https://api.replicate.com/v1/predictions/" # predictionId,
        [
          { name = "Authorization"; value = "Token " # apiKey },
        ],
        transform,
      );
      result;
    } catch (e) {
      "ERROR:HTTP request failed - " # e.message();
    };
  };

  // ── Existing query/update functions ────────────────────────────────────────

  public query func getMediaItemsPublic() : async [(Text, [(Principal, [MediaItem])])] {
    mediaItemsPublic.toArray().map(
      func((key, categoryMap)) {
        let categoryArray = categoryMap.toArray().map(
          func((principal, items)) {
            let itemsArray = items.reverse().toArray().sort(MediaItem.compareByCreated);
            (principal, itemsArray);
          }
        );
        (key, categoryArray);
      }
    );
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getGallery(user : Principal) : async [MediaItem] {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own gallery");
    };
    switch (mediaItems.get(user)) {
      case (null) { [] };
      case (?items) { items.reverse().toArray().sort(MediaItem.compareByCreated) };
    };
  };

  public shared ({ caller }) func addMediaItem(media : MediaItemInput) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add media items");
    };

    let newItem : MediaItem = {
      media with
      created = Time.now();
    };

    let userItems = switch (mediaItems.get(caller)) {
      case (null) { List.singleton<MediaItem>(newItem) };
      case (?existingItems) {
        existingItems.add(newItem);
        existingItems;
      };
    };

    mediaItems.add(caller, userItems);

    if (newItem.isPublic) {
      let category = switch (newItem.toolUsed) {
        case (#backgroundRemoval) { "removebg" };
        case (#objectRemoval) { "removal" };
        case (#watermarkRemoval) { "removal" };
        case (#logoRemoval) { "removal" };
        case (#textToImage) { "image_generation" };
        case (#videoGeneration) { "video_generation" };
      };

      let categoryMedia = switch (mediaItemsPublic.get(category)) {
        case (null) { Map.empty<Principal, List.List<MediaItem>>() };
        case (?categoryMap) { categoryMap };
      };

      let userCategoryItems = switch (categoryMedia.get(caller)) {
        case (null) { List.singleton<MediaItem>(newItem) };
        case (?existingItems) {
          existingItems.add(newItem);
          existingItems;
        };
      };

      categoryMedia.add(caller, userCategoryItems);
      mediaItemsPublic.add(category, categoryMedia);
    };
  };

  public shared ({ caller }) func deleteMediaItem(id : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete media items");
    };

    switch (mediaItems.get(caller)) {
      case (null) {};
      case (?items) {
        let filteredItems = items.filter(func(item) { item.title != id });
        mediaItems.add(caller, filteredItems);
      };
    };
  };
};
