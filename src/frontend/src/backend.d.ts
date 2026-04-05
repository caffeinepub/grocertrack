import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface PurchaseEntry {
    dateOfExpiry: Time;
    purchaseDate: Time;
    unit: string;
    totalCost: number;
    productName: string;
    notes: string;
    quantity: bigint;
    dateOfManufacture: Time;
    partyName: string;
    costPrice: number;
}
export interface PurchaseEntryWithId extends PurchaseEntry {
    id: bigint;
}
export type Time = bigint;
export interface Product {
    stockUnit: string;
    name: string;
    createdAt: Time;
    sellingPrice: number;
    partyName: string;
    costPrice: number;
    openingStock: bigint;
}
export interface backendInterface {
    addProduct(name: string, partyName: string, openingStock: bigint, stockUnit: string, costPrice: number, sellingPrice: number): Promise<void>;
    addPurchaseEntry(entry: PurchaseEntry): Promise<bigint>;
    deleteProduct(name: string): Promise<void>;
    deletePurchaseEntry(id: bigint): Promise<void>;
    getAllProducts(): Promise<Array<Product>>;
    getAllPurchaseEntries(): Promise<Array<PurchaseEntryWithId>>;
    getProduct(name: string): Promise<Product>;
    getPurchaseEntriesByProduct(productName: string): Promise<Array<PurchaseEntryWithId>>;
    getPurchaseEntry(id: bigint): Promise<PurchaseEntry>;
    getUniquePartyNames(): Promise<Array<string>>;
    updateProduct(name: string, updatedProduct: Product): Promise<void>;
    updatePurchaseEntry(id: bigint, updatedEntry: PurchaseEntry): Promise<void>;
}
