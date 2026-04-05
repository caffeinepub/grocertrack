import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Product, PurchaseEntry, PurchaseEntryWithId } from "../backend.d";
import { useActor } from "./useActor";

export function useGetAllProducts() {
  const { actor, isFetching } = useActor();
  return useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: async (): Promise<Product[]> => {
      if (!actor) return [];
      return actor.getAllProducts();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllPurchaseEntries() {
  const { actor, isFetching } = useActor();
  return useQuery<PurchaseEntryWithId[]>({
    queryKey: ["purchaseEntries"],
    queryFn: async (): Promise<PurchaseEntryWithId[]> => {
      if (!actor) return [];
      return actor.getAllPurchaseEntries() as unknown as Promise<
        PurchaseEntryWithId[]
      >;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetPurchaseEntriesByProduct(productName: string) {
  const { actor, isFetching } = useActor();
  return useQuery<PurchaseEntryWithId[]>({
    queryKey: ["purchaseEntries", productName],
    queryFn: async (): Promise<PurchaseEntryWithId[]> => {
      if (!actor || !productName) return [];
      return actor.getPurchaseEntriesByProduct(
        productName,
      ) as unknown as Promise<PurchaseEntryWithId[]>;
    },
    enabled: !!actor && !isFetching && !!productName,
  });
}

export function useGetUniquePartyNames() {
  const { actor, isFetching } = useActor();
  return useQuery<string[]>({
    queryKey: ["partyNames"],
    queryFn: async (): Promise<string[]> => {
      if (!actor) return [];
      return actor.getUniquePartyNames();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddProduct() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      name: string;
      partyName: string;
      openingStock: bigint;
      stockUnit: string;
      costPrice: number;
      sellingPrice: number;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.addProduct(
        params.name,
        params.partyName,
        params.openingStock,
        params.stockUnit,
        params.costPrice,
        params.sellingPrice,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["partyNames"] });
    },
  });
}

export function useUpdateProduct() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { name: string; updatedProduct: Product }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateProduct(params.name, params.updatedProduct);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useDeleteProduct() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deleteProduct(name);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["purchaseEntries"] });
    },
  });
}

export function useAddPurchaseEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (entry: PurchaseEntry) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.addPurchaseEntry(entry);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchaseEntries"] });
      queryClient.invalidateQueries({ queryKey: ["partyNames"] });
    },
  });
}

export function useUpdatePurchaseEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id: bigint; updatedEntry: PurchaseEntry }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updatePurchaseEntry(params.id, params.updatedEntry);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchaseEntries"] });
    },
  });
}

export function useDeletePurchaseEntry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.deletePurchaseEntry(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchaseEntries"] });
    },
  });
}
