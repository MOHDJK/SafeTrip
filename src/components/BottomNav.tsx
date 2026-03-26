import { Link, useLocation } from "react-router-dom";
import { Home, Map, Compass, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import SOSButton from "./SOSButton";

const navItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/trips", icon: Map, label: "Trips" },
  { to: "", icon: null, label: "SOS", isSOS: true },
  { to: "/explore", icon: Compass, label: "Explore" },
  { to: "/profile", icon: User, label: "Profile" },
];

const BottomNav = () => {
  const location = useLocation();

  return (
    <motion.nav
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 25, delay: 0.2 }}
      className="fixed bottom-4 left-4 right-4 z-50 glass-nav rounded-2xl shadow-2xl pb-safe"
    >
      <div className="mx-auto flex max-w-lg items-center justify-around py-1.5">
        {navItems.map((item) =>
          item.isSOS ? (
            <SOSButton key="sos" />
          ) : (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-3 py-2 text-xs transition-all duration-200",
                location.pathname === item.to
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <motion.div
                whileTap={{ scale: 0.85 }}
                animate={location.pathname === item.to ? { scale: 1.15 } : { scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                {item.icon && <item.icon className="h-5 w-5" />}
              </motion.div>
              <span className="font-medium">{item.label}</span>
              {location.pathname === item.to && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-1 h-1 w-6 rounded-full bg-primary shadow-[0_0_8px_2px_hsl(var(--primary)/0.4)]"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </Link>
          )
        )}
      </div>
    </motion.nav>
  );
};

export default BottomNav;
