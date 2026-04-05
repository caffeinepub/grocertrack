import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useGetAllProducts,
  useGetAllPurchaseEntries,
  useUpdateProduct,
} from "@/hooks/useQueries";
import { GripVertical, Loader2, Printer, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { Product } from "../backend.d";

const STORAGE_KEY = "grocertrack_pricelist_order";

function loadSavedOrder(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveOrder(order: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
  } catch {
    // ignore storage errors
  }
}

interface RowItem {
  product: Product;
  currentStock: number;
  unit: string;
}

interface EditingCell {
  productName: string;
  field: "wholesale" | "retail";
}

export default function PriceListInventoryTab() {
  const { data: products = [], isLoading: loadingProducts } =
    useGetAllProducts();
  const { data: allEntries = [], isLoading: loadingEntries } =
    useGetAllPurchaseEntries();
  const updateProduct = useUpdateProduct();

  const [search, setSearch] = useState("");
  const [orderedNames, setOrderedNames] = useState<string[]>([]);
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editValue, setEditValue] = useState("");
  const [prevValue, setPrevValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Drag state refs (no re-render needed)
  const dragIndexRef = useRef<number | null>(null);
  const dragOverIndexRef = useRef<number | null>(null);

  // Build stock map from entries
  const stockMap = useMemo(() => {
    const map: Record<string, { totalQty: number; unit: string }> = {};
    for (const e of allEntries) {
      const qty = Number(e.quantity) / 1000;
      if (!map[e.productName]) {
        map[e.productName] = { totalQty: 0, unit: e.unit };
      }
      map[e.productName].totalQty += qty;
    }
    return map;
  }, [allEntries]);

  // Build row data: stock = opening + purchase entries
  const allRows = useMemo((): RowItem[] => {
    return products.map((p) => {
      const s = stockMap[p.name];
      const currentStock = s
        ? s.totalQty + Number(p.openingStock) / 1000
        : Number(p.openingStock) / 1000;
      return {
        product: p,
        currentStock,
        unit: s?.unit || p.stockUnit,
      };
    });
  }, [products, stockMap]);

  // Initialize / sync orderedNames when products load
  useEffect(() => {
    if (products.length === 0) return;
    const saved = loadSavedOrder();
    const productNames = products.map((p) => p.name);

    // Merge: keep saved order for existing products, append new ones alphabetically
    const savedValid = saved.filter((n) => productNames.includes(n));
    const newNames = productNames
      .filter((n) => !savedValid.includes(n))
      .sort((a, b) => a.localeCompare(b));
    const merged = [...savedValid, ...newNames];
    setOrderedNames(merged);
  }, [products]);

  // Build display rows in the custom order, filtered by search
  const displayRows = useMemo(() => {
    const rowMap: Record<string, RowItem> = {};
    for (const row of allRows) {
      rowMap[row.product.name] = row;
    }
    return orderedNames
      .filter((name) => {
        const row = rowMap[name];
        return row && name.toLowerCase().includes(search.toLowerCase());
      })
      .map((name) => rowMap[name]);
  }, [orderedNames, allRows, search]);

  // Focus input when editing starts
  useEffect(() => {
    if (editingCell) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [editingCell]);

  const startEdit = useCallback(
    (
      productName: string,
      field: "wholesale" | "retail",
      currentVal: number,
    ) => {
      const val = currentVal > 0 ? String(currentVal) : "";
      setEditingCell({ productName, field });
      setEditValue(val);
      setPrevValue(val);
    },
    [],
  );

  const cancelEdit = useCallback(() => {
    setEditingCell(null);
    setEditValue("");
    setPrevValue("");
  }, []);

  const commitEdit = useCallback(
    async (product: Product) => {
      if (!editingCell) return;
      const num = Number.parseFloat(editValue);
      const value = Number.isNaN(num) || editValue === "" ? 0 : num;

      // No change, skip update
      if (String(value) === prevValue || (value === 0 && prevValue === "")) {
        setEditingCell(null);
        return;
      }

      const updatedProduct: Product = {
        ...product,
        costPrice:
          editingCell.field === "wholesale" ? value : product.costPrice,
        sellingPrice:
          editingCell.field === "retail" ? value : product.sellingPrice,
      };

      setEditingCell(null);

      try {
        await updateProduct.mutateAsync({
          name: product.name,
          updatedProduct,
        });
        toast.success(
          `${product.name} ${editingCell.field === "wholesale" ? "wholesale" : "retail"} price updated`,
        );
      } catch {
        toast.error("Failed to update price");
      }
    },
    [editingCell, editValue, prevValue, updateProduct],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, product: Product) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitEdit(product);
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancelEdit();
      }
    },
    [commitEdit, cancelEdit],
  );

  // ─── Drag and Drop ───────────────────────────────────────────────────────────

  const handleDragStart = useCallback(
    (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
      dragIndexRef.current = index;
      e.dataTransfer.effectAllowed = "move";
      e.currentTarget.style.opacity = "0.5";
    },
    [],
  );

  const handleDragEnd = useCallback(
    (e: React.DragEvent<HTMLTableRowElement>) => {
      e.currentTarget.style.opacity = "";
      dragIndexRef.current = null;
      dragOverIndexRef.current = null;
    },
    [],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      dragOverIndexRef.current = index;
    },
    [],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLTableRowElement>, dropIndex: number) => {
      e.preventDefault();
      const fromIndex = dragIndexRef.current;
      if (fromIndex === null || fromIndex === dropIndex) return;

      // We need to work with the filtered displayRows but update the full orderedNames
      // Get names of displayed rows
      const displayedNames = displayRows.map((r) => r.product.name);

      // Reorder the displayed names
      const reordered = [...displayedNames];
      const [moved] = reordered.splice(fromIndex, 1);
      reordered.splice(dropIndex, 0, moved);

      // Merge back into orderedNames preserving non-filtered items
      const filteredSet = new Set(displayedNames);
      const nonFiltered = orderedNames.filter((n) => !filteredSet.has(n));

      // Rebuild: replace filtered slots with reordered, keeping non-filtered in place
      const newOrder = orderedNames.map((name) => {
        if (!filteredSet.has(name)) return name;
        return null;
      });

      let ri = 0;
      const finalOrder = newOrder.map((slot) => {
        if (slot !== null) return slot;
        return reordered[ri++];
      });

      // Fallback: if complex merge fails, just concat
      const result =
        finalOrder.filter(Boolean).length === orderedNames.length
          ? (finalOrder as string[])
          : [...reordered, ...nonFiltered];

      setOrderedNames(result);
      saveOrder(result);
    },
    [displayRows, orderedNames],
  );

  const handlePrint = () => {
    window.print();
  };

  const isLoading = loadingProducts || loadingEntries;
  const today = new Date().toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      {/* Print styles — injected once */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .price-list-print-area,
          .price-list-print-area * { visibility: visible; }
          .price-list-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 24px;
          }
          .no-print { display: none !important; }
          .print-header { display: block !important; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ccc; padding: 6px 10px; font-size: 12px; }
          th { background: #f0fdf4; font-weight: 600; }
          tr:nth-child(even) td { background: #f9fafb; }
        }
        @media screen {
          .print-header { display: none; }
        }
      `}</style>

      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between no-print">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              data-ocid="pricelist.search_input"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button
            data-ocid="pricelist.save_button"
            variant="default"
            size="sm"
            onClick={handlePrint}
            className="gap-2 shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Printer className="h-4 w-4" /> Save as PDF
          </Button>
        </div>

        {/* Print-only header */}
        <div className="print-header mb-4">
          <h2 className="text-xl font-bold">
            GrocerTrack — Price List &amp; Inventory
          </h2>
          <p className="text-sm text-gray-600">Generated on: {today}</p>
        </div>

        {/* Table wrapper for print targeting */}
        <div className="price-list-print-area">
          <div className="bg-card rounded-xl shadow-card border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead className="w-10 text-xs font-semibold uppercase tracking-wide">
                    #
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide">
                    Item Name
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide">
                    Current Stock
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide">
                    Wholesale Price (₹)
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide">
                    Retail Price (₹)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div
                        data-ocid="pricelist.loading_state"
                        className="flex items-center justify-center gap-2 text-muted-foreground"
                      >
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading price list...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : displayRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12">
                      <div
                        data-ocid="pricelist.empty_state"
                        className="flex flex-col items-center gap-2 text-muted-foreground"
                      >
                        <p className="text-sm">
                          {search
                            ? "No products match your search."
                            : "No products added yet."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayRows.map((row, i) => {
                    const isEditingWholesale =
                      editingCell?.productName === row.product.name &&
                      editingCell.field === "wholesale";
                    const isEditingRetail =
                      editingCell?.productName === row.product.name &&
                      editingCell.field === "retail";

                    return (
                      <TableRow
                        key={row.product.name}
                        data-ocid={`pricelist.item.${i + 1}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, i)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => handleDragOver(e, i)}
                        onDrop={(e) => handleDrop(e, i)}
                        className="hover:bg-secondary/30 transition-colors cursor-default select-none"
                        style={{ userSelect: "none" }}
                      >
                        {/* # */}
                        <TableCell className="text-muted-foreground text-xs font-mono">
                          {i + 1}
                        </TableCell>

                        {/* Item Name with drag handle */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              className="no-print cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors"
                              title="Drag to reorder"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>
                            <span className="font-medium text-sm">
                              {row.product.name}
                            </span>
                          </div>
                        </TableCell>

                        {/* Current Stock */}
                        <TableCell className="text-sm">
                          <span>
                            {row.currentStock.toFixed(3)}{" "}
                            <span className="text-muted-foreground text-xs">
                              {row.unit}
                            </span>
                          </span>
                        </TableCell>

                        {/* Wholesale Price */}
                        <TableCell>
                          {isEditingWholesale ? (
                            <Input
                              ref={inputRef}
                              data-ocid={`pricelist.wholesale.input.${i + 1}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={() => commitEdit(row.product)}
                              onKeyDown={(e) => handleKeyDown(e, row.product)}
                              className="h-8 w-28 text-sm"
                              autoFocus
                            />
                          ) : (
                            <button
                              type="button"
                              data-ocid={`pricelist.wholesale.button.${i + 1}`}
                              onClick={() =>
                                startEdit(
                                  row.product.name,
                                  "wholesale",
                                  row.product.costPrice,
                                )
                              }
                              className="no-print text-sm font-medium text-left hover:text-primary hover:underline transition-colors min-w-[60px] px-1 py-0.5 rounded"
                              title="Click to edit"
                            >
                              {row.product.costPrice > 0 ? (
                                `₹${row.product.costPrice.toFixed(2)}`
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </button>
                          )}
                          {/* Print-only value */}
                          <span className="hidden print:inline text-sm">
                            {row.product.costPrice > 0
                              ? `₹${row.product.costPrice.toFixed(2)}`
                              : "—"}
                          </span>
                        </TableCell>

                        {/* Retail Price */}
                        <TableCell>
                          {isEditingRetail ? (
                            <Input
                              ref={inputRef}
                              data-ocid={`pricelist.retail.input.${i + 1}`}
                              type="number"
                              min="0"
                              step="0.01"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={() => commitEdit(row.product)}
                              onKeyDown={(e) => handleKeyDown(e, row.product)}
                              className="h-8 w-28 text-sm"
                              autoFocus
                            />
                          ) : (
                            <button
                              type="button"
                              data-ocid={`pricelist.retail.button.${i + 1}`}
                              onClick={() =>
                                startEdit(
                                  row.product.name,
                                  "retail",
                                  row.product.sellingPrice,
                                )
                              }
                              className="no-print text-sm font-medium text-left hover:text-primary hover:underline transition-colors min-w-[60px] px-1 py-0.5 rounded"
                              title="Click to edit"
                            >
                              {row.product.sellingPrice > 0 ? (
                                `₹${row.product.sellingPrice.toFixed(2)}`
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </button>
                          )}
                          {/* Print-only value */}
                          <span className="hidden print:inline text-sm">
                            {row.product.sellingPrice > 0
                              ? `₹${row.product.sellingPrice.toFixed(2)}`
                              : "—"}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Print footer */}
          <div className="print-header mt-4 text-xs text-gray-500">
            <p>Total items: {displayRows.length}</p>
          </div>
        </div>

        {/* Helper text */}
        {!isLoading && displayRows.length > 0 && (
          <p className="no-print text-xs text-muted-foreground text-center">
            💡 Click any price to edit it inline · Drag{" "}
            <GripVertical className="inline h-3 w-3" /> to reorder rows · Use
            "Save as PDF" to export
          </p>
        )}
      </div>
    </>
  );
}
