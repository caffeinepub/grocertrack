import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useDeleteProduct,
  useDeletePurchaseEntry,
  useGetAllProducts,
  useGetAllPurchaseEntries,
  useGetPurchaseEntriesByProduct,
  useUpdateProduct,
  useUpdatePurchaseEntry,
} from "@/hooks/useQueries";
import { exportToCsv } from "@/lib/csvExport";
import { fromIcpTime, icpTimeToInputDate, toIcpTime } from "@/lib/dateUtils";
import {
  ArrowUpDown,
  BarChart2,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Product, PurchaseEntryWithId } from "../backend.d";

const UNITS = ["kg", "g", "L", "ml", "pcs", "dozen", "box"];

type SortKey =
  | "name"
  | "stock"
  | "avgCost"
  | "sellingPrice"
  | "lastPurchaseDate";
type SortDir = "asc" | "desc";

interface StockHistoryTabProps {
  onNavigateToPurchase: (productName: string) => void;
}

// ─── Edit/Delete Entry Dialogs ────────────────────────────────────────────────

function EditEntryDialog({
  entry,
  onClose,
}: {
  entry: PurchaseEntryWithId;
  onClose: () => void;
}) {
  const updateEntry = useUpdatePurchaseEntry();
  const [qty, setQty] = useState(String(Number(entry.quantity) / 1000));
  const [unit, setUnit] = useState(entry.unit);
  const [costPrice, setCostPrice] = useState(String(entry.costPrice));
  const [mfgDate, setMfgDate] = useState(
    icpTimeToInputDate(entry.dateOfManufacture),
  );
  const [expiryDate, setExpiryDate] = useState(
    icpTimeToInputDate(entry.dateOfExpiry),
  );
  const [partyName, setPartyName] = useState(entry.partyName);
  const [notes, setNotes] = useState(entry.notes);
  const [purchaseDate, setPurchaseDate] = useState(
    icpTimeToInputDate(entry.purchaseDate),
  );

  const handleSave = async () => {
    const qtyNum = Number.parseFloat(qty);
    const costNum = Number.parseFloat(costPrice);
    if (Number.isNaN(qtyNum) || qtyNum <= 0) {
      toast.error("Quantity must be a positive number");
      return;
    }
    if (Number.isNaN(costNum) || costNum < 0) {
      toast.error("Cost price must be a non-negative number");
      return;
    }
    try {
      await updateEntry.mutateAsync({
        id: entry.id,
        updatedEntry: {
          productName: entry.productName,
          purchaseDate: purchaseDate
            ? toIcpTime(purchaseDate)
            : entry.purchaseDate,
          quantity: BigInt(Math.round(qtyNum * 1000)),
          unit,
          costPrice: costNum,
          totalCost: qtyNum * costNum,
          dateOfManufacture: mfgDate ? toIcpTime(mfgDate) : 0n,
          dateOfExpiry: expiryDate ? toIcpTime(expiryDate) : 0n,
          partyName,
          notes,
        },
      });
      toast.success("Purchase entry updated");
      onClose();
    } catch {
      toast.error("Failed to update entry");
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent data-ocid="edit_entry.dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Purchase Entry</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-qty">Quantity</Label>
              <Input
                id="edit-qty"
                data-ocid="edit_entry.qty.input"
                type="number"
                min="0"
                step="0.001"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger data-ocid="edit_entry.unit.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-cost">Cost Price / Unit (₹)</Label>
            <Input
              id="edit-cost"
              data-ocid="edit_entry.cost.input"
              type="number"
              min="0"
              step="0.01"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-purchase-date">Date of Purchase</Label>
            <Input
              id="edit-purchase-date"
              data-ocid="edit_entry.purchase_date.input"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-mfg">Mfg Date</Label>
              <Input
                id="edit-mfg"
                data-ocid="edit_entry.mfg_date.input"
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-expiry">Expiry Date</Label>
              <Input
                id="edit-expiry"
                data-ocid="edit_entry.expiry.input"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-party">Party Name</Label>
            <Input
              id="edit-party"
              data-ocid="edit_entry.party.input"
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-notes">Notes</Label>
            <Input
              id="edit-notes"
              data-ocid="edit_entry.notes.input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            data-ocid="edit_entry.cancel_button"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={updateEntry.isPending}
            data-ocid="edit_entry.save_button"
          >
            {updateEntry.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Edit Product Dialog ──────────────────────────────────────────────────────

function EditProductDialog({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const updateProduct = useUpdateProduct();
  const [costPrice, setCostPrice] = useState(String(product.costPrice));
  const [sellingPrice, setSellingPrice] = useState(
    product.sellingPrice > 0 ? String(product.sellingPrice) : "",
  );
  const [openingStock, setOpeningStock] = useState(
    String(Number(product.openingStock) / 1000),
  );
  const [stockUnit, setStockUnit] = useState(product.stockUnit);

  const handleSave = async () => {
    const costNum = Number.parseFloat(costPrice);
    const openingNum = Number.parseFloat(openingStock);
    const sellingNum = sellingPrice ? Number.parseFloat(sellingPrice) : 0;
    if (Number.isNaN(costNum) || costNum < 0) {
      toast.error("Cost price must be a non-negative number");
      return;
    }
    if (Number.isNaN(openingNum) || openingNum < 0) {
      toast.error("Opening stock must be a non-negative number");
      return;
    }
    try {
      await updateProduct.mutateAsync({
        name: product.name,
        updatedProduct: {
          ...product,
          costPrice: costNum,
          sellingPrice: sellingNum,
          openingStock: BigInt(Math.round(openingNum * 1000)),
          stockUnit,
        },
      });
      toast.success(`${product.name} updated successfully`);
      onClose();
    } catch {
      toast.error("Failed to update product");
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent data-ocid="edit_product.dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="space-y-1.5">
            <Label>Product Name</Label>
            <Input value={product.name} disabled className="opacity-60" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ep-cost">Cost Price (₹)</Label>
              <Input
                id="ep-cost"
                data-ocid="edit_product.cost.input"
                type="number"
                min="0"
                step="0.01"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ep-selling">Selling Price (₹)</Label>
              <Input
                id="ep-selling"
                data-ocid="edit_product.selling.input"
                type="number"
                min="0"
                step="0.01"
                placeholder="Optional"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ep-stock">Opening Stock</Label>
              <Input
                id="ep-stock"
                data-ocid="edit_product.stock.input"
                type="number"
                min="0"
                step="0.001"
                value={openingStock}
                onChange={(e) => setOpeningStock(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Stock Unit</Label>
              <Select value={stockUnit} onValueChange={setStockUnit}>
                <SelectTrigger data-ocid="edit_product.unit.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            data-ocid="edit_product.cancel_button"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={updateProduct.isPending}
            data-ocid="edit_product.save_button"
          >
            {updateProduct.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Product Detail Modal ─────────────────────────────────────────────────────

function ProductDetailModal({
  product,
  onClose,
  onAddPurchase,
}: {
  product: Product;
  onClose: () => void;
  onAddPurchase: (name: string) => void;
}) {
  const { data: entries = [], isLoading } = useGetPurchaseEntriesByProduct(
    product.name,
  );
  const deleteEntry = useDeletePurchaseEntry();

  const [editingEntry, setEditingEntry] = useState<PurchaseEntryWithId | null>(
    null,
  );
  const [deletingEntry, setDeletingEntry] =
    useState<PurchaseEntryWithId | null>(null);

  const sortedEntries = useMemo(() => {
    return [...entries].sort(
      (a, b) => Number(b.purchaseDate) - Number(a.purchaseDate),
    );
  }, [entries]);

  const handleExportModal = () => {
    const rows = sortedEntries.map((e) => ({
      "Date of Purchase": fromIcpTime(e.purchaseDate),
      "Party Name": e.partyName,
      Quantity: `${Number(e.quantity) / 1000} ${e.unit}`,
      "Cost Price/Unit (₹)": e.costPrice.toFixed(2),
      "Total Cost (₹)": e.totalCost.toFixed(2),
      "Date of Manufacture": fromIcpTime(e.dateOfManufacture),
      "Date of Expiry": fromIcpTime(e.dateOfExpiry),
      Notes: e.notes,
    }));
    exportToCsv(`${product.name}-purchase-history.csv`, rows);
  };

  const handleDeleteEntry = async () => {
    if (!deletingEntry) return;
    try {
      await deleteEntry.mutateAsync(deletingEntry.id);
      toast.success("Purchase entry deleted");
      setDeletingEntry(null);
    } catch {
      toast.error("Failed to delete entry");
    }
  };

  return (
    <>
      <Dialog open onOpenChange={onClose}>
        <DialogContent
          data-ocid="product_history.dialog"
          className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-lg font-semibold">
                {product.name} — Purchase History
              </DialogTitle>
              <div className="flex gap-2">
                <Button
                  data-ocid="product_history.export.button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportModal}
                  className="gap-1 text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
                <Button
                  data-ocid="product_history.add_purchase.button"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onAddPurchase(product.name);
                  }}
                  className="gap-1 text-xs bg-primary text-primary-foreground hover:bg-primary/90 rounded-full"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Purchase
                </Button>
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              {product.sellingPrice > 0 && (
                <Badge variant="secondary" className="text-xs">
                  Selling ₹{product.sellingPrice.toFixed(2)}
                </Badge>
              )}
              <Badge variant="secondary" className="text-xs">
                Cost ₹{product.costPrice.toFixed(2)}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {entries.length} entries
              </Badge>
            </div>
          </DialogHeader>

          <div className="overflow-auto flex-1 mt-2">
            {isLoading ? (
              <div
                data-ocid="product_history.loading_state"
                className="flex justify-center py-12 text-muted-foreground"
              >
                Loading entries...
              </div>
            ) : sortedEntries.length === 0 ? (
              <div
                data-ocid="product_history.empty_state"
                className="text-center py-12 text-muted-foreground"
              >
                No purchase entries yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/50">
                    <TableHead className="text-xs font-semibold">
                      Date
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Party
                    </TableHead>
                    <TableHead className="text-xs font-semibold">Qty</TableHead>
                    <TableHead className="text-xs font-semibold">
                      Cost/Unit
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Total
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Mfg Date
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Expiry
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Notes
                    </TableHead>
                    <TableHead className="text-xs font-semibold">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedEntries.map((e, i) => (
                    <TableRow
                      key={`${String(e.purchaseDate)}-${e.partyName}-${i}`}
                      data-ocid={`product_history.item.${i + 1}`}
                      className="text-sm"
                    >
                      <TableCell className="whitespace-nowrap">
                        {fromIcpTime(e.purchaseDate)}
                      </TableCell>
                      <TableCell>{e.partyName}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {Number(e.quantity) / 1000} {e.unit}
                      </TableCell>
                      <TableCell>₹{e.costPrice.toFixed(2)}</TableCell>
                      <TableCell>₹{e.totalCost.toFixed(2)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {fromIcpTime(e.dateOfManufacture)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {fromIcpTime(e.dateOfExpiry)}
                      </TableCell>
                      <TableCell
                        className="max-w-[100px] truncate"
                        title={e.notes}
                      >
                        {e.notes || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            data-ocid={`product_history.edit_button.${i + 1}`}
                            onClick={() => setEditingEntry(e)}
                            className="h-7 w-7 p-0 hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            data-ocid={`product_history.delete_button.${i + 1}`}
                            onClick={() => setDeletingEntry(e)}
                            className="h-7 w-7 p-0 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit entry dialog */}
      {editingEntry && (
        <EditEntryDialog
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
        />
      )}

      {/* Delete entry confirmation */}
      <AlertDialog
        open={!!deletingEntry}
        onOpenChange={(open) => !open && setDeletingEntry(null)}
      >
        <AlertDialogContent data-ocid="delete_entry.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Purchase Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this purchase entry. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="delete_entry.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="delete_entry.confirm_button"
              onClick={handleDeleteEntry}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function StockHistoryTab({
  onNavigateToPurchase,
}: StockHistoryTabProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const { data: products = [], isLoading: loadingProducts } =
    useGetAllProducts();
  const { data: allEntries = [] } = useGetAllPurchaseEntries();
  const deleteProduct = useDeleteProduct();

  const stockMap = useMemo(() => {
    const map: Record<
      string,
      {
        totalQty: number;
        totalCostWeighted: number;
        unit: string;
        lastPurchaseDate: bigint;
      }
    > = {};
    for (const e of allEntries) {
      const qty = Number(e.quantity) / 1000;
      if (!map[e.productName]) {
        map[e.productName] = {
          totalQty: 0,
          totalCostWeighted: 0,
          unit: e.unit,
          lastPurchaseDate: 0n,
        };
      }
      map[e.productName].totalQty += qty;
      map[e.productName].totalCostWeighted += qty * e.costPrice;
      if (e.purchaseDate > map[e.productName].lastPurchaseDate) {
        map[e.productName].lastPurchaseDate = e.purchaseDate;
      }
    }
    return map;
  }, [allEntries]);

  const tableData = useMemo(() => {
    return products
      .map((p) => {
        const s = stockMap[p.name];
        const totalQty = s
          ? s.totalQty + Number(p.openingStock) / 1000
          : Number(p.openingStock) / 1000;
        const avgCost =
          s && s.totalQty > 0 ? s.totalCostWeighted / s.totalQty : p.costPrice;
        return {
          product: p,
          totalStock: totalQty,
          avgCost,
          unit: s?.unit || p.stockUnit,
          lastPurchaseDate: s?.lastPurchaseDate || p.createdAt,
        };
      })
      .filter((row) =>
        row.product.name.toLowerCase().includes(search.toLowerCase()),
      );
  }, [products, stockMap, search]);

  const sorted = useMemo(() => {
    return [...tableData].sort((a, b) => {
      let av: string | number;
      let bv: string | number;
      if (sortKey === "name") {
        av = a.product.name.toLowerCase();
        bv = b.product.name.toLowerCase();
      } else if (sortKey === "stock") {
        av = a.totalStock;
        bv = b.totalStock;
      } else if (sortKey === "avgCost") {
        av = a.avgCost;
        bv = b.avgCost;
      } else if (sortKey === "lastPurchaseDate") {
        av = Number(a.lastPurchaseDate);
        bv = Number(b.lastPurchaseDate);
      } else {
        av = a.product.sellingPrice;
        bv = b.product.sellingPrice;
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [tableData, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const handleExport = () => {
    const rows = sorted.map((row) => ({
      "Product Name": row.product.name,
      "Total Stock": `${row.totalStock.toFixed(3)} ${row.unit}`,
      "Avg Cost Price (₹)": row.avgCost.toFixed(2),
      "Selling Price (₹)":
        row.product.sellingPrice > 0
          ? row.product.sellingPrice.toFixed(2)
          : "—",
      "Party Name": row.product.partyName,
    }));
    exportToCsv("stock-summary.csv", rows);
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      await deleteProduct.mutateAsync(deletingProduct.name);
      toast.success(`${deletingProduct.name} deleted successfully`);
      setDeletingProduct(null);
    } catch {
      toast.error("Failed to delete product");
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            data-ocid="stock.search_input"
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
          data-ocid="stock.export.button"
          variant="outline"
          size="sm"
          onClick={handleExport}
          className="gap-2 shrink-0"
        >
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl shadow-card border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/50 hover:bg-secondary/50">
              <TableHead>
                <button
                  type="button"
                  data-ocid="stock.name.toggle"
                  onClick={() => toggleSort("name")}
                  className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide hover:text-primary transition-colors"
                >
                  Product Name <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  data-ocid="stock.stock.toggle"
                  onClick={() => toggleSort("stock")}
                  className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide hover:text-primary transition-colors"
                >
                  Total Stock <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  data-ocid="stock.avgcost.toggle"
                  onClick={() => toggleSort("avgCost")}
                  className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide hover:text-primary transition-colors"
                >
                  Avg Cost <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  data-ocid="stock.selling.toggle"
                  onClick={() => toggleSort("sellingPrice")}
                  className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide hover:text-primary transition-colors"
                >
                  Selling Price <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  data-ocid="stock.lastpurchase.toggle"
                  onClick={() => toggleSort("lastPurchaseDate")}
                  className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide hover:text-primary transition-colors"
                >
                  Last Purchase <ArrowUpDown className="h-3 w-3" />
                </button>
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Margin
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wide">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingProducts ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <div
                    data-ocid="stock.loading_state"
                    className="text-muted-foreground"
                  >
                    Loading products...
                  </div>
                </TableCell>
              </TableRow>
            ) : sorted.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <div
                    data-ocid="stock.empty_state"
                    className="flex flex-col items-center gap-2 text-muted-foreground"
                  >
                    <BarChart2 className="h-10 w-10 opacity-30" />
                    <p className="text-sm">
                      {search
                        ? "No products match your search."
                        : "No products added yet."}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              sorted.map((row, i) => {
                const hasSellingPrice = row.product.sellingPrice > 0;
                const margin =
                  hasSellingPrice && row.avgCost > 0
                    ? ((row.product.sellingPrice - row.avgCost) / row.avgCost) *
                      100
                    : null;
                return (
                  <TableRow
                    key={row.product.name}
                    data-ocid={`stock.item.${i + 1}`}
                    className="hover:bg-secondary/30 transition-colors"
                  >
                    <TableCell>
                      <button
                        type="button"
                        data-ocid={`stock.product.link.${i + 1}`}
                        onClick={() => setSelectedProduct(row.product)}
                        className="font-semibold text-primary hover:underline text-left"
                      >
                        {row.product.name}
                      </button>
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.totalStock.toFixed(3)}{" "}
                      <span className="text-muted-foreground text-xs">
                        {row.unit}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      ₹{row.avgCost.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {hasSellingPrice
                        ? `₹${row.product.sellingPrice.toFixed(2)}`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                      {row.lastPurchaseDate && Number(row.lastPurchaseDate) > 0
                        ? fromIcpTime(row.lastPurchaseDate)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {margin !== null ? (
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            margin >= 0
                              ? "bg-accent text-accent-foreground"
                              : "bg-destructive/10 text-destructive"
                          }`}
                        >
                          {margin.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          data-ocid={`stock.edit_button.${i + 1}`}
                          onClick={() => setEditingProduct(row.product)}
                          className="h-7 w-7 p-0 hover:text-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          data-ocid={`stock.delete_button.${i + 1}`}
                          onClick={() => setDeletingProduct(row.product)}
                          className="h-7 w-7 p-0 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Product detail modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddPurchase={(name) => {
            setSelectedProduct(null);
            onNavigateToPurchase(name);
          }}
        />
      )}

      {/* Edit product dialog */}
      {editingProduct && (
        <EditProductDialog
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
        />
      )}

      {/* Delete product confirmation */}
      <AlertDialog
        open={!!deletingProduct}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <AlertDialogContent data-ocid="delete_product.dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deletingProduct?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deletingProduct?.name}</strong>? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="delete_product.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="delete_product.confirm_button"
              onClick={handleDeleteProduct}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
