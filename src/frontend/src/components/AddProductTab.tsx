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
import { useAddProduct, useGetAllProducts } from "@/hooks/useQueries";
import { Loader2, Package } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const UNITS = ["kg", "g", "L", "ml", "pcs", "dozen", "box"];

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = () => ({
  name: "",
  openingStock: "",
  stockUnit: "kg",
  costPrice: "",
  sellingPrice: "",
  dateOfPurchase: today(),
});

export default function AddProductTab() {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: products = [] } = useGetAllProducts();
  const addProduct = useAddProduct();

  const profitMargin =
    form.costPrice && form.sellingPrice && Number.parseFloat(form.costPrice) > 0
      ? (
          ((Number.parseFloat(form.sellingPrice) -
            Number.parseFloat(form.costPrice)) /
            Number.parseFloat(form.costPrice)) *
          100
        ).toFixed(1)
      : "";

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Required";
    if (
      products.some(
        (p) => p.name.toLowerCase() === form.name.trim().toLowerCase(),
      )
    )
      e.name = "Product already exists";
    if (
      !form.openingStock ||
      Number.isNaN(Number(form.openingStock)) ||
      Number(form.openingStock) < 0
    )
      e.openingStock = "Enter valid stock";
    if (
      !form.costPrice ||
      Number.isNaN(Number(form.costPrice)) ||
      Number(form.costPrice) < 0
    )
      e.costPrice = "Enter valid cost";
    if (
      form.sellingPrice &&
      (Number.isNaN(Number(form.sellingPrice)) || Number(form.sellingPrice) < 0)
    )
      e.sellingPrice = "Enter valid price";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      await addProduct.mutateAsync({
        name: form.name.trim(),
        partyName: "",
        openingStock: BigInt(
          Math.round(Number.parseFloat(form.openingStock) * 1000),
        ),
        stockUnit: form.stockUnit,
        costPrice: Number.parseFloat(form.costPrice),
        sellingPrice: form.sellingPrice
          ? Number.parseFloat(form.sellingPrice)
          : 0,
      });
      toast.success(`Product "${form.name}" added successfully!`);
      setForm(emptyForm());
      setErrors({});
    } catch {
      toast.error("Failed to save product. Please try again.");
    }
  };

  const field = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-card border-border">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Package className="h-5 w-5 text-primary" />
            Register New Product
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Product Name */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Product Name <span className="text-destructive">*</span>
            </Label>
            <Input
              data-ocid="product.name.input"
              placeholder="e.g. Toor Dal"
              value={form.name}
              onChange={(e) => field("name", e.target.value)}
              className={errors.name ? "border-destructive" : ""}
            />
            {errors.name && (
              <p
                data-ocid="product.name.error_state"
                className="text-xs text-destructive"
              >
                {errors.name}
              </p>
            )}
          </div>

          {/* Date of Purchase */}
          <div className="space-y-1">
            <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Date of Purchase (Opening Stock)
            </Label>
            <Input
              data-ocid="product.purchase_date.input"
              type="date"
              value={form.dateOfPurchase}
              onChange={(e) => field("dateOfPurchase", e.target.value)}
            />
          </div>

          {/* Opening Stock + Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Opening Stock <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="product.opening_stock.input"
                type="number"
                min="0"
                step="0.001"
                placeholder="0.00"
                value={form.openingStock}
                onChange={(e) => field("openingStock", e.target.value)}
                className={errors.openingStock ? "border-destructive" : ""}
              />
              {errors.openingStock && (
                <p
                  data-ocid="product.openingStock.error_state"
                  className="text-xs text-destructive"
                >
                  {errors.openingStock}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Unit
              </Label>
              <Select
                value={form.stockUnit}
                onValueChange={(v) => field("stockUnit", v)}
              >
                <SelectTrigger data-ocid="product.unit.select">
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

          {/* Cost + Selling + Margin */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Cost Price (₹) <span className="text-destructive">*</span>
              </Label>
              <Input
                data-ocid="product.cost_price.input"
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
                  data-ocid="product.costPrice.error_state"
                  className="text-xs text-destructive"
                >
                  {errors.costPrice}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Selling Price (₹)
              </Label>
              <Input
                data-ocid="product.selling_price.input"
                type="number"
                min="0"
                step="0.01"
                placeholder="Optional"
                value={form.sellingPrice}
                onChange={(e) => field("sellingPrice", e.target.value)}
                className={errors.sellingPrice ? "border-destructive" : ""}
              />
              {errors.sellingPrice && (
                <p
                  data-ocid="product.sellingPrice.error_state"
                  className="text-xs text-destructive"
                >
                  {errors.sellingPrice}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Profit Margin
              </Label>
              <div
                className={`flex items-center justify-center h-10 rounded-lg border border-border font-semibold text-sm ${
                  profitMargin && Number.parseFloat(profitMargin) >= 0
                    ? "bg-accent text-accent-foreground"
                    : profitMargin
                      ? "bg-destructive/10 text-destructive"
                      : "bg-secondary text-muted-foreground"
                }`}
              >
                {profitMargin ? `${profitMargin}%` : "\u2014"}
              </div>
            </div>
          </div>

          <Button
            data-ocid="product.save_button"
            onClick={handleSave}
            disabled={addProduct.isPending}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-full font-semibold py-5"
          >
            {addProduct.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Product"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
