/**
 * MarketplaceHome.tsx — public Market Link homepage
 * --------------------------------------------------
 * Buyer-only landing area. Tabs:
 *
 *   Browse Supply  — supplier listings (BuyerActions: Negotiate, Request Agreement)
 *   Place Order    — order form + buyer's own orders beside it (Edit/Delete)
 *
 * Top bar:
 *   • "Home" icon → AgroClimate main homepage ("/").
 *   • "Market Link" brand link → THIS page ("/marketplace") — never restarts the app.
 *
 * Strict routing rule: buyers stay inside /marketplace and are never sent
 * to /dashboard.
 */

import { MarketplaceLayout } from "@/components/market/MarketplaceLayout";
import { SupplyList } from "@/components/market/SupplyList";
import { PlaceOrderForm, OwnOrderListing } from "@/components/market/Orders";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, Sprout, ShoppingBag, Home, Store } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function MarketplaceHome() {
  const { user, loading } = (useAuth() as any) ?? { user: null, loading: false };
  if (loading) return null;
  if (!user) return <Navigate to="/marketplace/auth" replace />;

  return (
    <MarketplaceLayout requireAuth>
      {/* Top nav: brand returns to marketplace home, Home returns to AgroClimate root. */}
      <div className="flex items-center justify-between mb-3">
        <Link to="/marketplace" className="flex items-center gap-1 font-semibold">
          <Store className="h-4 w-4 text-primary" /> Market Link
        </Link>
        <Link to="/">
          <Button variant="ghost" size="sm"><Home className="h-4 w-4 mr-1" /> Home</Button>
        </Link>
      </div>

      <section className="text-center py-6">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Connect with African farmers, directly.</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl mx-auto text-sm md:text-base">
          Discover verified supply and post your demand while keeping trade coordination visible and fair.
        </p>
        <div className="flex justify-center gap-2 mt-4 flex-wrap">
          <Link to="/marketplace/supply"><Button>Browse Supply <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
          <Link to="/marketplace/orders"><Button variant="outline">Place an Order</Button></Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
        {[
          { icon: ShoppingBag, title: "Supplier Listings", desc: "Real-time produce from verified farmers. Negotiate or request an agreement." },
          { icon: Sprout, title: "Place Order", desc: "Post buyer demand — suppliers respond, negotiate, accept or decline." },
        ].map((c) => (
          <Card key={c.title}><CardContent className="pt-5">
            <c.icon className="h-6 w-6 text-primary mb-2" />
            <h3 className="font-semibold">{c.title}</h3>
            <p className="text-xs text-muted-foreground">{c.desc}</p>
          </CardContent></Card>
        ))}
      </section>

      <Tabs defaultValue="supply">
        <TabsList>
          <TabsTrigger value="supply">Supplier Listings</TabsTrigger>
          <TabsTrigger value="order">Place Order</TabsTrigger>
        </TabsList>

        <TabsContent value="supply">
          {/* Public supplier listings — buyer actions only. Owner-edit disabled. */}
          <SupplyList requireAuthForChat />
        </TabsContent>

        <TabsContent value="order">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle className="text-base">New buyer order</CardTitle></CardHeader>
              <CardContent><PlaceOrderForm /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Your orders</CardTitle></CardHeader>
              <CardContent><OwnOrderListing /></CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </MarketplaceLayout>
  );
}
