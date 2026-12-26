import { workspaceNavigation } from "./navigation";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import {
  ShoppingCart,
  Bell,
  ChevronDown,
  ChevronLeft,
  Home,
  User,
  Wrench,
  Heart,
  Menu,
  List,
  Plus,
  Package,
  Truck,
  History,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDemo } from "./store";
import { activeUserId, canOperate } from "./operations";
import { switchDemoRole } from "./enhancements";
import { Onboarding } from "./welcome-auth";
export function Shell({ children }: { children: ReactNode }) {
  const { state, setState, ready } = useDemo();
  const path = useLocation().pathname;
  const [roles, setRoles] = useState(false);
  const [menu, setMenu] = useState(false);
  const router = useRouter();
  const search = useLocation().search as { saved?: string };
  const savedView = path === "/search" && search.saved === "yes";
  const isHome = path === "/";
  const workspaceRole = state.role.toLowerCase();
  const workRole = state.role !== "Customer" && !!workspaceNavigation[workspaceRole];
  const noShopping = state.role === "Delivery" || state.role === "Admin";
  const workspaceSection = path.split("/")[3];
  const bottomItems: {
    label: string;
    section?: string;
    to?: string;
    add?: boolean;
    Icon: typeof Home;
  }[] =
    state.role === "Mechanic"
      ? [
          { label: "Home", section: "dashboard", Icon: Home },
          { label: "Spare Parts", section: "requests", Icon: List },
          { label: "Sell Part", to: "/sell-part", Icon: Plus },
          { label: "Services", section: "bookings", Icon: Wrench },
          { label: "Account", section: "profile", Icon: User },
        ]
      : state.role === "Dealer"
        ? [
            { label: "Home", section: "dashboard", Icon: Home },
            { label: "Inventory", section: "inventory", Icon: Package },
            { label: "Add Part", section: "inventory", add: true, Icon: Plus },
            { label: "Orders", section: "orders", Icon: ShoppingCart },
            { label: "Account", section: "profile", Icon: User },
          ]
        : state.role === "Delivery"
          ? [
              { label: "Home", section: "dashboard", Icon: Home },
              { label: "Assigned Deliveries", section: "assigned", Icon: Truck },
              { label: "Delivery History", section: "history", Icon: History },
              { label: "Notifications", section: "notifications", Icon: Bell },
              { label: "Account", section: "profile", Icon: User },
            ]
          : [];
  const workspaceQuery = useLocation().search as { add?: string };
  const isProduct = path.startsWith("/product/");
  const titles: Record<string, string> = {
    "/search": savedView ? "Saved parts" : "Spare parts",
    "/cart": "Your cart",
    "/checkout": "Checkout",
    "/categories": "Categories",
    "/sellers": "Dealers",
    "/requests": "Part requests",
    "/orders": "Your orders",
    "/account": "Your account",
    "/notifications": "Notifications",
    "/vehicles": "My vehicles",
    "/settings": "Settings",
    "/sell-part": "Sell Part",
    "/my-listings": "My listings",
    "/book-mechanic": "Book a mechanic",
    "/bookings": "My bookings",
    "/auth": "Join DEPANEH",
  };
  const title = titles[path] ?? (path.startsWith("/workspace/") ? "Workspace" : undefined);
  const count = Object.values(state.cart).reduce((a, b) => a + b, 0);
  const unread = state.notifications.filter(
    (n) => n.userId === activeUserId(state) && !n.read,
  ).length;
  const initials = state.profile.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      className={`app ${isHome ? "is-home" : ""} ${isProduct ? "is-product" : ""} ${titles[path] ? "has-title" : ""}`}
    >
      <header className="site-header">
        <div className="wrap appbar">
          {isHome || workRole ? (
            <>
              <button className="round-btn" aria-label="Open menu" onClick={() => setMenu(true)}>
                <Menu size={20} />
              </button>
              <Link to="/account" className="hello">
                <span className="avatar">{initials}</span>
                <span>Hi, {state.profile.name.split(" ")[0]}</span>
              </Link>
              <Link className="round-btn end" to="/notifications" aria-label="Notifications">
                <Bell size={20} />
                {unread > 0 && <span className="count">{unread}</span>}
              </Link>
            </>
          ) : (
            <>
              <button
                className="round-btn"
                aria-label="Go back"
                onClick={() => router.history.back()}
              >
                <ChevronLeft size={22} />
              </button>
              <strong className="appbar-title">{title ?? "DEPANEH"}</strong>
              <Link className="round-btn end" to="/cart" aria-label={`Cart, ${count} items`}>
                <ShoppingCart size={19} />
                {count > 0 && <span className="count">{count}</span>}
              </Link>
            </>
          )}
        </div>
        <div className="wrap topbar">
          <Link to="/" className="brand" aria-label="DEPANEH home">
            <span className="brand-mark">D</span>DEPANEH
          </Link>
          {!workRole && (
            <nav className="desktop-nav">
              <Link to="/search" activeProps={{ className: "active" }}>
                Spare parts
              </Link>
              <Link to="/categories" activeProps={{ className: "active" }}>
                Categories
              </Link>
              <Link to="/sellers" activeProps={{ className: "active" }}>
                Dealers
              </Link>
              <Link to="/requests" activeProps={{ className: "active" }}>
                Request a part
              </Link>
            </nav>
          )}
          <div className="header-tools">
            <button className="icon-btn" aria-label="Open menu" onClick={() => setMenu(true)}>
              <Menu size={20} />
            </button>
            {!noShopping && (
              <Link
                className="icon-btn"
                to="/search"
                search={{ saved: "yes" }}
                aria-label="Saved parts"
              >
                <Heart size={20} />
              </Link>
            )}
            <Link className="icon-btn" to="/notifications" aria-label="Notifications">
              <Bell size={20} />
              {unread > 0 && <span className="count">{unread}</span>}
            </Link>
            {!noShopping && (
              <Link className="icon-btn" to="/cart" aria-label={`Cart, ${count} items`}>
                <ShoppingCart size={20} />
                {count > 0 && <span className="count">{count}</span>}
              </Link>
            )}
            <button
              className="role-switch"
              aria-label="Switch demo role"
              onClick={() => setRoles(true)}
            >
              <span className="avatar">{initials}</span>
              <span className="role-name">{state.role}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap page" data-testid={ready ? "demo-ready" : "demo-loading"}>
        {!canOperate(state) && !path.startsWith("/workspace/") && (
          <div role="alert" className="toast-demo mb-6">
            This demo account is suspended. Shopping and operational actions are disabled.
          </div>
        )}
        {children}
      </main>
      <footer className="wrap">
        <div className="footer">
          <span>© 2026 DEPANEH, The Gambia</span>
          <span>Demo version. Products, orders and contacts are sample data.</span>
        </div>
      </footer>
      {state.role !== "Admin" && (
        <nav className="mobile-nav" aria-label="Main">
          {workRole
            ? bottomItems.map((item) => {
                const active = item.section
                  ? path.startsWith(`/workspace/${workspaceRole}/`) &&
                    workspaceSection === item.section &&
                    (item.section !== "inventory" || !!workspaceQuery.add === !!item.add)
                  : path === item.to;
                return (
                  <Link
                    key={item.label}
                    to={item.section ? "/workspace/$role/$section" : "/sell-part"}
                    params={{ role: workspaceRole, section: item.section ?? "dashboard" }}
                    search={item.add ? { add: "yes" } : {}}
                    className={active ? "on" : ""}
                    aria-current={active ? "page" : undefined}
                    aria-label={item.label}
                  >
                    <item.Icon />
                    <span className="nav-label">{item.label}</span>
                  </Link>
                );
              })
            : (
                [
                  { label: "Home", to: "/", Icon: Home, on: isHome },
                  {
                    label: "Spare Parts",
                    to: "/search",
                    Icon: List,
                    on: path === "/search" && !savedView,
                  },
                  { label: "Sell Part", to: "/sell-part", Icon: Plus, on: path === "/sell-part" },
                  { label: "Cart", to: "/cart", Icon: ShoppingCart, on: path === "/cart" },
                  { label: "Account", to: "/account", Icon: User, on: path === "/account" },
                ] as const
              ).map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  search={{}}
                  className={`${item.on ? "on" : ""} ${item.label === "Sell Part" ? "sell-action" : ""}`}
                  aria-label={item.label}
                  aria-current={item.on ? "page" : undefined}
                >
                  <item.Icon />
                  {item.label === "Cart" && count > 0 && <span className="count">{count}</span>}
                  <span className="nav-label">{item.label}</span>
                </Link>
              ))}
        </nav>
      )}
      <Onboarding />
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Menu</DialogTitle>
            <DialogDescription>Go to any part of DEPANEH.</DialogDescription>
          </DialogHeader>
          <nav className="menu-list">
            {workRole &&
              workspaceNavigation[workspaceRole]?.map((item) => (
                <Link
                  key={item.section}
                  to="/workspace/$role/$section"
                  params={{ role: workspaceRole, section: item.section }}
                  className={path === `/workspace/${workspaceRole}/${item.section}` ? "active" : ""}
                  aria-current={
                    path === `/workspace/${workspaceRole}/${item.section}` ? "page" : undefined
                  }
                  onClick={() => setMenu(false)}
                >
                  <item.Icon size={16} />
                  {item.label}
                </Link>
              ))}
            {!noShopping &&
              (
                [
                  ["/requests", "Request a part"],
                  ["/categories", "Categories"],
                  ["/sellers", "Dealers"],
                  ["/orders", "My orders"],
                  ["/vehicles", "My vehicles"],
                  ["/my-listings", "My listings"],
                  ["/book-mechanic", "Book a mechanic"],
                  ["/bookings", "My bookings"],
                  ["/auth", "Sign in / Register"],
                ] as const
              )
                .filter(
                  ([to]) =>
                    !workRole ||
                    ["/auth", "/categories", "/sellers", "/book-mechanic"].includes(to),
                )
                .map(([to, label]) => (
                  <Link key={to} to={to} onClick={() => setMenu(false)}>
                    {label}
                  </Link>
                ))}
            {workRole && !noShopping && (
              <Link to="/search" onClick={() => setMenu(false)}>
                Find spare parts
              </Link>
            )}
            {!noShopping && (
              <Link to="/search" search={{ saved: "yes" }} onClick={() => setMenu(false)}>
                Saved parts
              </Link>
            )}
            {noShopping && (
              <Link to="/auth" onClick={() => setMenu(false)}>
                Sign in / Register
              </Link>
            )}
            <button
              onClick={() => {
                setMenu(false);
                setRoles(true);
              }}
            >
              Switch demo role ({state.role})
            </button>
          </nav>
        </DialogContent>
      </Dialog>
      <Dialog open={roles} onOpenChange={setRoles}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Explore DEPANEH</DialogTitle>
            <DialogDescription>
              Choose a simulated account. No real sign-in is required.
            </DialogDescription>
          </DialogHeader>
          <div className="role-grid">
            {["Customer", "Mechanic", "Dealer", "Delivery", "Admin"].map((role) => (
              <Link
                key={role}
                to={role === "Customer" ? "/account" : "/workspace/$role/$section"}
                {...(role === "Customer"
                  ? {}
                  : { params: { role: role.toLowerCase(), section: "dashboard" } })}
                className="role-card"
                onClick={() => {
                  setState((s) => switchDemoRole(s, role));
                  setRoles(false);
                }}
              >
                <User size={22} />
                <strong>
                  {role === "Admin"
                    ? "Administrator"
                    : role === "Customer"
                      ? "Vehicle Owner"
                      : role}
                </strong>
                <span className="muted text-xs">
                  {role === "Customer"
                    ? "Shop parts & manage orders"
                    : role === "Mechanic"
                      ? "Source parts & compare offers"
                      : role === "Dealer"
                        ? "Manage inventory & respond to requests"
                        : role === "Delivery"
                          ? "Manage your delivery assignments"
                          : "Oversee the marketplace"}
                </span>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
