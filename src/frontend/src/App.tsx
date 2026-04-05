import AddProductTab from "@/components/AddProductTab";
import PriceListInventoryTab from "@/components/PriceListInventoryTab";
import PurchaseEntryTab from "@/components/PurchaseEntryTab";
import StockHistoryTab from "@/components/StockHistoryTab";
import { Toaster } from "@/components/ui/sonner";
import { Leaf } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

type TabId = "purchase" | "addProduct" | "stock" | "priceList";

const TABS: { id: TabId; label: string }[] = [
  { id: "purchase", label: "Purchase Entry" },
  { id: "addProduct", label: "Add Product" },
  { id: "stock", label: "Purchase History" },
  { id: "priceList", label: "Price List & Inventory" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("purchase");
  const [prefillProduct, setPrefillProduct] = useState("");

  const handleNavigateToPurchase = (productName: string) => {
    setPrefillProduct(productName);
    setActiveTab("purchase");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-sidebar border-b border-border shadow-xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-8 w-8 bg-primary rounded-lg flex items-center justify-center">
              <Leaf className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">
              GrocerTrack
            </span>
          </div>

          {/* Tabs */}
          <nav
            data-ocid="nav.tab"
            className="flex items-center gap-1 bg-secondary rounded-full p-1 flex-wrap justify-center"
          >
            {TABS.map((tab) => (
              <button
                type="button"
                key={tab.id}
                data-ocid={`nav.${tab.id}.link`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Spacer */}
          <div className="hidden sm:block w-[140px] shrink-0" />
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-foreground">
            {activeTab === "purchase" && "Record Purchase"}
            {activeTab === "addProduct" && "Add New Product"}
            {activeTab === "stock" && "Purchase History"}
            {activeTab === "priceList" && "Price List & Inventory"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeTab === "purchase" &&
              "Log incoming stock and purchase details"}
            {activeTab === "addProduct" &&
              "Register a new product with opening stock"}
            {activeTab === "stock" &&
              "View inventory levels and full purchase history"}
            {activeTab === "priceList" &&
              "Manage wholesale and retail prices with current stock"}
          </p>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === "purchase" && (
              <PurchaseEntryTab
                prefillProductName={prefillProduct}
                onPrefillConsumed={() => setPrefillProduct("")}
              />
            )}
            {activeTab === "addProduct" && <AddProductTab />}
            {activeTab === "stock" && (
              <StockHistoryTab
                onNavigateToPurchase={handleNavigateToPurchase}
              />
            )}
            {activeTab === "priceList" && <PriceListInventoryTab />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-muted-foreground border-t border-border bg-sidebar">
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary hover:underline"
        >
          caffeine.ai
        </a>
      </footer>

      <Toaster position="top-right" richColors />
    </div>
  );
}
