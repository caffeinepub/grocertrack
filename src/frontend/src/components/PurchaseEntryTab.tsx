import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useAddPurchaseEntry,
  useGetAllProducts,
  useGetUniquePartyNames,
} from "@/hooks/useQueries";
import { toIcpTime } from "@/lib/dateUtils";
import { Loader2, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const UNITS = ["kg", "g", "L", "ml", "pcs", "dozen", "box"];

interface PurchaseEntryTabProps {
  prefillProductName?: string;
  onPrefillConsumed?: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = () => ({
  productName: "",
  quantity: "",
  unit: "kg",
  costPrice: "",
  dateOfPurchase: today(),
  dateOfManufacture: "",
  dateOfExpiry: "",
  notes: "",
  partyName: "",
});

export default function PurchaseEntryTab({
  prefillProductName,
  onPrefillConsumed,
}: PurchaseEntryTabProps) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: products = [] } = useGetAllProducts();
  const { data: partyNames = [] } = useGetUniquePartyNames();
  const addEntry = useAddPurchaseEntry();

  useEffect(() => {
    if (prefillProductName) {
      setForm((prev) => ({ ...prev, productName: prefillProductName }));
      onPrefillConsumed?.();
    }
  }, [prefillProductName, onPrefillConsumed]);

  const totalCost =
    form.quantity && form.costPrice
      ? (
          Number.parseFloat(form.quantity) * Number.parseFloat(form.costPrice)
        ).toFixed(2)
      : "";

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.productName.trim()) e.productName = "Required";
    if (
      !form.quantity ||
      Number.isNaN(Number(form.quantity)) ||
      Number(form.quantity) <= 0
    )
      e.quantity = "Enter valid quantity";
    if (
      !form.costPrice ||
      Number.isNaN(Number(form.costPrice)) ||
      Number(form.costPrice) < 0
    )
      e.costPrice = "Enter valid cost";
    if (!form.dateOfPurchase) e.dateOfPurchase = "Required";
    if (!form.dateOfManufacture) e.dateOfManufacture = "Required";
    if (!form.dateOfExpiry) e.dateOfExpiry = "Required";
    if (
      form.dateOfManufacture &&
      form.dateOfExpiry &&
      form.dateOfExpiry <= form.dateOfManufacture
    )
      e.dateOfExpiry = "Must be after manufacture date";
    if (!form.partyName.trim()) e.partyName = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      await addEntry.mutateAsync({
        productName: form.productName.trim(),
        quantity: BigInt(Math.round(Number.parseFloat(form.quantity) * 1000)),
        unit: form.unit,
        costPrice: Number.parseFloat(form.costPrice),
        totalCost: Number.parseFloat(totalCost),
        dateOfManufacture: toIcpTime(form.dateOfManufacture),
        dateOfExpiry: toIcpTime(form.dateOfExpiry),
        purchaseDate: toIcpTime(form.dateOfPurchase),
        notes: form.notes,
        partyName: form.partyName.trim(),
      });
      toast.success("Purchase entry saved successfully!");
      setForm(emptyForm());
      setErrors({});
    } catch {
      toast.error("Failed to save entry. Please try again.");
    }
  };

  const field = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const productSuggestions = products.map((p) => p.name);

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShoppingCart className="h-5 w-5 text-primary" />
            New Purchase Entry
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Product Name */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Product Name <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                data-ocid="purchase.product_name.input"
                list="product-suggestions"
                placeholder="e.g. Basmati Rice"
                value={form.productName}
                onChange={(e) => field("productName", e.target.value)}
                className={errors.productName ? "border-destructive" : ""}
              />
              <datalist id="product-suggestions">
                {productSuggestions.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            {errors.productName && (
              <p
                data-ocid="purchase.productName.error_state"
                className="text-xs text-destructive"
              >
                {errors.productName}
              </p>
            )}
          </div>

          {/* Quantity + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Quantity <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="purchase.quantity.input"
                type="number"
                min="0"
                step="0.001"
                placeholder="0.00"
                value={form.quantity}
                onChange={(e) => field("quantity", e.target.value)}
                className={errors.quantity ? "border-destructive" : ""}
              />
              {errors.quantity && (
                <p
                  data-ocid="purchase.quantity.error_state"
                  className="text-xs text-destructive"
                >
                  {errors.quantity}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Unit
              </Label>
              <Select value={form.unit} onValueChange={(v) => field("unit", v)}>
                <SelectTrigger data-ocid="purchase.unit.select">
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

          {/* Cost + Total */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Cost Price / Unit (₹){" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="purchase.cost_price.input"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.costPrice}
                onChange={(e) => field("costPrice", e.target.value)}
                className={errors.costPrice ? "border-destructive" : ""}
              />
              {errors.costPrice && (
                <p
                  data-ocid="purchase.costPrice.error_state"
                  className="text-xs text-destructive"
                >
                  {errors.costPrice}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Total Cost (₹)
              </Label>
              <Input
                readOnly
                value={totalCost ? `₹${totalCost}` : ""}
                placeholder="Auto-calculated"
                className="bg-secondary text-muted-foreground cursor-not-allowed"
              />
            </div>
          </div>

          {/* Date of Purchase */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Date of Purchase <span className="text-destructive">*</span>
            </Label>
            <Input
              data-ocid="purchase.purchase_date.input"
              type="date"
              value={form.dateOfPurchase}
              onChange={(e) => field("dateOfPurchase", e.target.value)}
              className={errors.dateOfPurchase ? "border-destructive" : ""}
            />
            {errors.dateOfPurchase && (
              <p
                data-ocid="purchase.purchaseDate.error_state"
                className="text-xs text-destructive"
              >
                {errors.dateOfPurchase}
              </p>
            )}
          </div>

          {/* Manufacture + Expiry Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Date of Manufacture <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="purchase.mfg_date.input"
                type="date"
                value={form.dateOfManufacture}
                onChange={(e) => field("dateOfManufacture", e.target.value)}
                className={errors.dateOfManufacture ? "border-destructive" : ""}
              />
              {errors.dateOfManufacture && (
                <p className="text-xs text-destructive">
                  {errors.dateOfManufacture}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Date of Expiry <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="purchase.expiry_date.input"
                type="date"
                value={form.dateOfExpiry}
                onChange={(e) => field("dateOfExpiry", e.target.value)}
                className={errors.dateOfExpiry ? "border-destructive" : ""}
              />
              {errors.dateOfExpiry && (
                <p
                  data-ocid="purchase.expiryDate.error_state"
                  className="text-xs text-destructive"
                >
                  {errors.dateOfExpiry}
                </p>
              )}
            </div>
          </div>

          {/* Party Name */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Source Party Name <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                data-ocid="purchase.party_name.input"
                list="party-suggestions"
                placeholder="Supplier or party name"
                value={form.partyName}
                onChange={(e) => field("partyName", e.target.value)}
                className={errors.partyName ? "border-destructive" : ""}
              />
              <datalist id="party-suggestions">
                {partyNames.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            {errors.partyName && (
              <p
                data-ocid="purchase.partyName.error_state"
                className="text-xs text-destructive"
              >
                {errors.partyName}
              </p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Notes
            </Label>
            <Textarea
              data-ocid="purchase.notes.textarea"
              placeholder="Optional notes about this purchase..."
              rows={3}
              value={form.notes}
              onChange={(e) => field("notes", e.target.value)}
            />
          </div>

          <Button
            data-ocid="purchase.save_button"
            onClick={handleSave}
            disabled={addEntry.isPending}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-full font-semibold py-5"
          >
            {addEntry.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Entry"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
