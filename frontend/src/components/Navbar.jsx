import { Link, useLocation, useNavigate } from "react-router-dom";
import { Sparkles, ShoppingBag, User, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContextStore";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const linkClass = (path) =>
    `text-sm font-medium transition ${
      location.pathname === path ? "text-purple-700 font-semibold" : "text-gray-700 hover:text-purple-700"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-purple-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-black">
          <span className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
          StyleFit <span className="text-purple-600">AI</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          <Link to="/catalog" className={linkClass("/catalog")}>Catalog</Link>
          <Link to="/studio" className={linkClass("/studio")}>Try-On Studio</Link>
          <Link to="/size-guide" className={linkClass("/size-guide")}>Size Guide</Link>
          {user && <Link to="/dashboard" className={linkClass("/dashboard")}>Wardrobe</Link>}
          {user?.role === "admin" && (
            <Link to="/admin" className={`${linkClass("/admin")} flex items-center gap-1`}>
              <ShieldCheck className="w-4 h-4" /> Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 text-sm font-medium text-gray-800 bg-purple-50 px-3 py-1.5 rounded-full hover:bg-purple-100"
              >
                <User className="w-4 h-4 text-purple-600" />
                {user.name.split(" ")[0]}
              </Link>
              <Link to="/dashboard?tab=cart" className="p-2 rounded-full hover:bg-purple-50 text-gray-700" title="Cart">
                <ShoppingBag className="w-5 h-5" />
              </Link>
              <button
                onClick={() => { logout(); navigate("/login"); }}
                className="p-2 rounded-full hover:bg-red-50 text-gray-500 hover:text-red-600 cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-purple-700 px-3 py-1.5">
                Log in
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold bg-black text-white px-4 py-2 rounded-full hover:bg-purple-700 transition"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}