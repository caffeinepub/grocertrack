import Set "mo:core/Set";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Order "mo:core/Order";
import Map "mo:core/Map";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Nat "mo:core/Nat";

persistent actor {
  type Product = {
    name : Text;
    partyName : Text;
    openingStock : Nat;
    stockUnit : Text;
    costPrice : Float;
    sellingPrice : Float;
    createdAt : Time.Time;
  };

  type PurchaseEntry = {
    productName : Text;
    partyName : Text;
    quantity : Nat;
    unit : Text;
    costPrice : Float;
    totalCost : Float;
    dateOfManufacture : Time.Time;
    dateOfExpiry : Time.Time;
    notes : Text;
    purchaseDate : Time.Time;
  };

  type PurchaseEntryWithId = {
    id : Nat;
    productName : Text;
    partyName : Text;
    quantity : Nat;
    unit : Text;
    costPrice : Float;
    totalCost : Float;
    dateOfManufacture : Time.Time;
    dateOfExpiry : Time.Time;
    notes : Text;
    purchaseDate : Time.Time;
  };

  module Product {
    public func compare(p1 : Product, p2 : Product) : Order.Order {
      Text.compare(p1.name, p2.name);
    };
  };

  func entryWithIdCompare(a : PurchaseEntryWithId, b : PurchaseEntryWithId) : Order.Order {
    Text.compare(a.partyName, b.partyName);
  };

  func toEntryWithId(id : Nat, e : PurchaseEntry) : PurchaseEntryWithId = {
    id;
    productName = e.productName;
    partyName = e.partyName;
    quantity = e.quantity;
    unit = e.unit;
    costPrice = e.costPrice;
    totalCost = e.totalCost;
    dateOfManufacture = e.dateOfManufacture;
    dateOfExpiry = e.dateOfExpiry;
    notes = e.notes;
    purchaseDate = e.purchaseDate;
  };

  // Persistent storage - data survives upgrades
  let products = Map.empty<Text, Product>();
  let purchaseEntries = Map.empty<Nat, PurchaseEntry>();
  var nextPurchaseId : Nat = 1;

  // Product CRUD

  public shared func addProduct(name : Text, partyName : Text, openingStock : Nat, stockUnit : Text, costPrice : Float, sellingPrice : Float) : async () {
    if (products.containsKey(name)) { Runtime.trap("Product already exists") };
    products.add(name, { name; partyName; openingStock; stockUnit; costPrice; sellingPrice; createdAt = Time.now() });
  };

  public shared func updateProduct(name : Text, updatedProduct : Product) : async () {
    if (not products.containsKey(name)) { Runtime.trap("Product does not exist") };
    products.add(name, updatedProduct);
  };

  public shared func deleteProduct(name : Text) : async () {
    if (not products.containsKey(name)) { Runtime.trap("Product does not exist") };
    products.remove(name);
  };

  public query func getProduct(name : Text) : async Product {
    switch (products.get(name)) {
      case (null) { Runtime.trap("Product does not exist") };
      case (?p) { p };
    };
  };

  public query func getAllProducts() : async [Product] {
    products.values().toArray().sort();
  };

  // Purchase Entry CRUD

  public shared func addPurchaseEntry(entry : PurchaseEntry) : async Nat {
    let id = nextPurchaseId;
    purchaseEntries.add(id, entry);
    nextPurchaseId += 1;
    id;
  };

  public shared func updatePurchaseEntry(id : Nat, updatedEntry : PurchaseEntry) : async () {
    if (not purchaseEntries.containsKey(id)) { Runtime.trap("Purchase entry does not exist") };
    purchaseEntries.add(id, updatedEntry);
  };

  public shared func deletePurchaseEntry(id : Nat) : async () {
    if (not purchaseEntries.containsKey(id)) { Runtime.trap("Purchase entry does not exist") };
    purchaseEntries.remove(id);
  };

  public query func getPurchaseEntry(id : Nat) : async PurchaseEntry {
    switch (purchaseEntries.get(id)) {
      case (null) { Runtime.trap("Purchase entry does not exist") };
      case (?e) { e };
    };
  };

  public query func getAllPurchaseEntries() : async [PurchaseEntryWithId] {
    purchaseEntries.toArray()
      .map(func((id, e) : (Nat, PurchaseEntry)) : PurchaseEntryWithId { toEntryWithId(id, e) })
      .sort(entryWithIdCompare);
  };

  public query func getPurchaseEntriesByProduct(productName : Text) : async [PurchaseEntryWithId] {
    purchaseEntries.toArray()
      .filter(func((_, e) : (Nat, PurchaseEntry)) : Bool { e.productName == productName })
      .map(func((id, e) : (Nat, PurchaseEntry)) : PurchaseEntryWithId { toEntryWithId(id, e) });
  };

  // Unique Party Names

  public query func getUniquePartyNames() : async [Text] {
    let partyNames = Set.empty<Text>();
    for (p in products.values()) { partyNames.add(p.partyName) };
    for (e in purchaseEntries.values()) { partyNames.add(e.partyName) };
    partyNames.values().toArray().sort();
  };
};
