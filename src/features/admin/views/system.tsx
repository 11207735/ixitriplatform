"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePlatform, updatePlatform } from "@/features/platform/store";
import { ArrowUpRight, Eye, Globe2, ShieldCheck } from "lucide-react";
import { useAdmin } from "../admin-context";
import {
  Panel,
  SectionIntro,
  BackendNotice,
  Field,
  SearchToolbar,
  StatusBadge,
  Modal,
  DetailGrid,
} from "../components/primitives";
import { DataTable } from "../components/data-table";
export function LanguagesView() {
  const { products, notify, saveProduct, shared } = useAdmin();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [language, setLanguage] = useState("EN");
  const [version, setVersion] = useState(0);
  const product = products.find((p) => p.id === productId);
  const key = `${productId}-${language}`;
  const saved = product?.translations?.[language as "EN" | "FR" | "ES"];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (!product) return;
    saveProduct({
      ...product,
      translations: {
        ...product.translations,
        [language]: {
          title: String(data.get("title")).trim(),
          description: String(data.get("description")).trim(),
          subtitle: String(data.get("subtitle") ?? "").trim(),
        },
      },
    });
    notify(
      shared
        ? "Translation updated in guide shops. Check the server save status."
        : "Translation saved in this browser’s guide shops.",
    );
  }
  return (
    <>
      <SectionIntro
        title="Speak your traveler’s language"
        description="Edit the product text shown in English, French and Spanish guide shops."
      />
      <BackendNotice>
        Saved translations appear in guide shops when travelers select the
        matching language. Missing translations keep the original text. Add each
        language below.
      </BackendNotice>
      <div className="ad-language-cards">
        {[
          { code: "EN", label: "English" },
          { code: "FR", label: "Français" },
          { code: "ES", label: "Español" },
        ].map((lang) => (
          <button
            className={`ad-panel ${language === lang.code ? "selected" : ""}`}
            key={lang.code}
            onClick={() => {
              setLanguage(lang.code);
              setVersion((v) => v + 1);
            }}
            aria-pressed={language === lang.code}
          >
            <Globe2 size={23} />
            <strong>{lang.label}</strong>
            <span>
              {
                products.filter((p) =>
                  p.languages.includes(lang.code as "EN" | "FR" | "ES"),
                ).length
              }{" "}
              product language tags
            </span>
          </button>
        ))}
      </div>
      <Panel
        title="Product translation"
        subtitle="Saved text is shared with guide shops using this product"
      >
        <form
          className="ad-form ad-form-padded"
          key={`${key}-${version}`}
          onSubmit={submit}
        >
          <div className="ad-form-grid">
            <Field label="Product">
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Target language">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {["EN", "FR", "ES"].map((lang) => (
                  <option key={lang}>{lang}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Localized product title">
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              defaultValue={
                saved?.title ?? (language === "EN" ? product?.title : "")
              }
            />
          </Field>
          <Field label="Localized description">
            <textarea
              name="description"
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              defaultValue={
                saved?.description ??
                (language === "EN" ? product?.description : "")
              }
            />
          </Field>
          <Field label="Localized product subtitle (optional)">
            <input
              name="subtitle"
              maxLength={500}
              defaultValue={
                saved?.subtitle ?? (language === "EN" ? product?.subtitle : "")
              }
            />
          </Field>
          <div className="ad-dialog-actions">
            <button
              className="ad-button"
              type="button"
              onClick={() => {
                setVersion((v) => v + 1);
                notify("Unsaved translation edits canceled.");
              }}
            >
              Cancel edits
            </button>
            <button className="ad-button ad-primary" type="submit">
              {shared ? "Save translation" : "Save translation"}
            </button>
          </div>
        </form>
      </Panel>
    </>
  );
}
export function PreferencesView({ profile = false }: { profile?: boolean }) {
  const { notify, log, shared } = useAdmin();
  const platform = usePlatform();
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Record<string, string>>({
    name: profile ? "IXITRI Owner" : platform.settings.name,
    email: "",
    origin: typeof window === "undefined" ? "" : window.location.origin,
    timezone: "Africa/Casablanca",
    settlement: "14",
    policy:
      "Review refunds, cancellations and disputes before making earnings available.",
    ...platform.preferences?.[profile ? "profile" : "platform"],
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next = Object.fromEntries(
      [...data.entries()].map(([k, v]) => [k, String(v).trim()]),
    );
    if (!profile) {
      try {
        const url = new URL(next.origin);
        if (
          url.protocol !== "https:" &&
          !(url.protocol === "http:" && url.hostname === "localhost")
        )
          throw new Error();
        if (url.username || url.password) throw new Error();
      } catch {
        setError(
          "Use an HTTPS platform URL or http://localhost for development.",
        );
        return;
      }
      if (
        !/^\d+$/.test(next.settlement) ||
        Number(next.settlement) < 1 ||
        Number(next.settlement) > 180
      ) {
        setError("Settlement delay must be a whole number from 1 to 180 days.");
        return;
      }
    }
    setError("");
    setSaved((values) => ({ ...values, ...next }));
    if (shared) {
      updatePlatform((state) => ({
        ...state,
        settings: profile
          ? state.settings
          : { ...state.settings, name: next.name },
        preferences: {
          ...state.preferences,
          [profile ? "profile" : "platform"]: { ...saved, ...next },
        },
      }));
    }
    log(
      profile ? "profile preferences" : "platform settings",
      profile ? "owner" : "platform",
      "Administrator preferences updated.",
    );
    notify(
      shared
        ? "Preferences updated. Check the server save status."
        : "Preferences saved in this page only. No real account, settlement rule or platform setting changed.",
    );
  }
  return (
    <>
      <SectionIntro
        title={profile ? "Your owner profile" : "Platform preferences"}
        description={
          profile
            ? "A profile preview for the IXITRI platform owner."
            : "Preview operational settings before configuring trusted server services."
        }
      />
      <BackendNotice />
      <Panel
        title={profile ? "Profile details" : "General & settlement settings"}
        subtitle="Local preview form"
      >
        <form
          className="ad-form ad-form-padded"
          key={version}
          onSubmit={submit}
        >
          {error && (
            <p className="ad-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="ad-form-grid">
            <Field label={profile ? "Display name" : "Platform name"}>
              <input
                required
                name="name"
                minLength={3}
                maxLength={80}
                defaultValue={saved.name}
              />
            </Field>
            {profile ? (
              <Field label="Email">
                <input
                  type="email"
                  required
                  name="email"
                  defaultValue={saved.email}
                />
              </Field>
            ) : (
              <Field label="Public platform URL">
                <input
                  type="url"
                  required
                  name="origin"
                  defaultValue={saved.origin}
                />
              </Field>
            )}
            <Field label="Time zone">
              <select name="timezone" defaultValue={saved.timezone}>
                <option>Africa/Casablanca</option>
                <option>Europe/Paris</option>
                <option>UTC</option>
              </select>
            </Field>
            <Field label={profile ? "Role" : "Checkout destination"}>
              <input
                value={
                  profile
                    ? shared
                      ? "Platform administrator"
                      : "Platform administrator · not authenticated"
                    : "Etsy only"
                }
                readOnly
              />
            </Field>
          </div>
          {!profile && (
            <>
              <Field
                label="Settlement delay (days)"
                hint="Preview policy only. Elapsed time alone never authorizes availability."
              >
                <input
                  required
                  name="settlement"
                  type="number"
                  min={1}
                  max={180}
                  step={1}
                  defaultValue={saved.settlement}
                />
              </Field>
              <Field label="Refund and dispute review policy">
                <textarea
                  required
                  name="policy"
                  minLength={20}
                  maxLength={2000}
                  defaultValue={saved.policy}
                  rows={3}
                />
              </Field>
              <Field label="Default commission policy">
                <input
                  readOnly
                  value="Fixed amount per verified Etsy line · configured per product"
                />
              </Field>
            </>
          )}
          <div className="ad-dialog-actions">
            <button
              className="ad-button"
              type="button"
              onClick={() => {
                setVersion((v) => v + 1);
                setError("");
                notify("Unsaved preference edits canceled.");
              }}
            >
              Cancel edits
            </button>
            <button type="submit" className="ad-button ad-primary">
              Save preferences
            </button>
          </div>
        </form>
      </Panel>
      <div className="ad-security-note">
        <ShieldCheck size={17} /> Roles, credentials and operational policy
        enforcement belong on an authorized server.
      </div>
    </>
  );
}
export function AuditLogsView() {
  const { audit } = useAdmin();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<(typeof audit)[number] | null>(null);
  return (
    <>
      <SectionIntro
        title="A transparent trail of decisions"
        description="Recorded platform changes and administrator actions."
      />
      <BackendNotice>
        This browser history is not an authoritative audit log. Production audit
        entries must be append-only, server-authenticated and include
        before/after state.
      </BackendNotice>
      <Panel>
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search audit actions or references"
        />
        <DataTable
          label="Platform audit history"
          rows={audit.filter((a) =>
            `${a.action} ${a.entity} ${a.reason}`
              .toLowerCase()
              .includes(query.toLowerCase()),
          )}
          columns={[
            {
              key: "action",
              label: "Action",
              render: (a) => <strong>{a.action}</strong>,
            },
            {
              key: "entity",
              label: "Reference",
              render: (a) => <span className="ad-mono">{a.entity}</span>,
            },
            {
              key: "actor",
              label: "Actor",
              render: () => "Not recorded",
            },
            { key: "date", label: "Date", render: (a) => a.date.slice(0, 10) },
            {
              key: "scope",
              label: "Source",
              render: (a) => (
                <StatusBadge
                  status={a.action.startsWith("Local:") ? "local" : "platform"}
                />
              ),
            },
            {
              key: "details",
              label: "Details",
              render: (a) => (
                <button
                  className="ad-icon-button"
                  aria-label={`View audit ${a.id}`}
                  onClick={() => setSelected(a)}
                >
                  <Eye size={17} />
                </button>
              ),
            },
          ]}
        />
      </Panel>
      {selected && (
        <Modal title="Audit details" onClose={() => setSelected(null)}>
          <DetailGrid
            items={[
              ["Action", selected.action],
              ["Reference", selected.entity],
              ["Reason", selected.reason],
              ["Timestamp", selected.date],
              ["Authenticated actor", "Not recorded"],
              ["Before / after", "Not recorded for this entry."],
            ]}
          />
        </Modal>
      )}
    </>
  );
}
export function LogoutView() {
  const router = useRouter();
  const { shared } = useAdmin();
  const [error, setError] = useState("");
  if (shared)
    return (
      <Panel title="Sign out of Admin">
        <div className="ad-form-padded">
          <p>Your saved shop changes stay available on all devices.</p>
          {error && <p role="alert">{error}</p>}
          <button
            className="ad-button ad-primary"
            onClick={async () => {
              try {
                const response = await fetch("/api/admin/session", {
                  method: "DELETE",
                });
                if (!response.ok)
                  throw new Error("Could not sign out. Please try again.");
                router.push("/admin");
                router.refresh();
              } catch (error) {
                setError(
                  error instanceof Error
                    ? error.message
                    : "Could not sign out.",
                );
              }
            }}
          >
            Sign out
          </button>
        </div>
      </Panel>
    );
  return (
    <div className="ad-logout-panel">
      <Panel
        title="You’re exploring a public preview"
        subtitle="No authenticated session exists"
      >
        <div className="ad-form-padded">
          <p className="ad-muted">
            There is no real account to sign out of. Product and guide updates
            remain saved in this browser after reload. Authentication and server
            session revocation will be introduced in a later phase.
          </p>
          <Link href="/" className="ad-button ad-primary">
            Return to public site <ArrowUpRight size={16} />
          </Link>
          <Link href="/login" className="ad-button">
            View sign-in placeholder
          </Link>
        </div>
      </Panel>
    </div>
  );
}
