import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from "react-router-dom";
import Layout from "./components/Layout";
import Archive from "./pages/Archive";
import Catalog from "./pages/Catalog";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Stats from "./pages/Stats";
import Settings from "./pages/Settings";
import { useEventStream } from "./hooks";
import { useStartPage } from "./lib/startPage";

function RedirectToSpool() {
  const { tagId } = useParams<{ tagId: string }>();
  return (
    <Navigate
      to={`/inventory?spool=${encodeURIComponent(tagId ?? "")}`}
      replace
    />
  );
}

function RedirectToStartPage() {
  const [startPage] = useStartPage();
  return <Navigate to={`/${startPage}`} replace />;
}

export default function App() {
  useEventStream();
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<RedirectToStartPage />} />
          <Route path="live" element={<Dashboard />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="inventory/archive" element={<Archive />} />
          <Route path="inventory/:tagId" element={<RedirectToSpool />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="stats" element={<Stats />} />
          <Route path="settings" element={<Settings />} />
          <Route
            path="settings/printers"
            element={<Navigate to="/settings" replace />}
          />
          <Route
            path="filaments"
            element={<Navigate to="/catalog" replace />}
          />
          <Route path="spools" element={<Navigate to="/inventory" replace />} />
          <Route path="spools/:tagId" element={<RedirectToSpool />} />
          <Route
            path="printers"
            element={<Navigate to="/settings" replace />}
          />
          <Route path="*" element={<RedirectToStartPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
