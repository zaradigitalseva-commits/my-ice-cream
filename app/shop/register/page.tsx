"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, type User } from "firebase/auth";
import { collection, doc, getDoc, getDocs, limit, query, serverTimestamp, where, writeBatch } from "firebase/firestore/lite";
import { auth, db, googleProvider } from "@/lib/firebase";
import { compressImageToWebP } from "@/lib/image-compression";

export default function ShopRegisterPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [existingShop, setExistingShop] = useState<{ id: string; name?: string; shopName?: string; status?: string; city?: string } | null>(null);
  const [registrationBlocked, setRegistrationBlocked] = useState(false);
  const [checkingRegistration, setCheckingRegistration] = useState(true);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General Store");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [imageBusy, setImageBusy] = useState<"logo" | "banner" | "">("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { if (!auth) { setCheckingRegistration(false); return; } return onAuthStateChanged(auth, (nextUser) => setUser(nextUser?.isAnonymous ? null : nextUser)); }, []);

  useEffect(() => {
    let cancelled = false;
    async function checkExistingRegistration() {
      if (!user || !db) { setExistingShop(null); setCheckingRegistration(false); return; }
      setCheckingRegistration(true);
      let ownerLockFound = false;
      setRegistrationBlocked(false);
      try {
        const lockSnap = await getDoc(doc(db, "shopOwnerLocks", user.uid));
        if (cancelled) return;
        if (!lockSnap.exists()) {
          // Older shops may still store ownerUid directly on the shop document.
          const legacyOwned = await getDocs(query(collection(db, "shops"), where("ownerUid", "==", user.uid), limit(1)));
          if (cancelled) return;
          if (legacyOwned.empty) { setExistingShop(null); setRegistrationBlocked(false); return; }
          const legacyShop = legacyOwned.docs[0];
          const legacyData = { id: legacyShop.id, ...legacyShop.data() } as { id: string; name?: string; shopName?: string; status?: string; city?: string };
          if ((legacyData.status || "pending").toLowerCase() === "live") { router.replace("/shop"); return; }
          setExistingShop(legacyData);
          setRegistrationBlocked(false);
          return;
        }
        ownerLockFound = true;
        setRegistrationBlocked(true);
        const shopId = String(lockSnap.data().shopId || "");
        if (!shopId) { setMessage("Aapki purani registration ka owner lock mila hai, lekin shop ID nahi mili. Admin se jaanch karayein; dobara register na karein."); return; }
        const shopSnap = await getDoc(doc(db, "shops", shopId));
        if (cancelled) return;
        if (!shopSnap.exists()) { setMessage("Aapki purani registration ka lock mila hai. Shop record Admin se verify ho raha hai; dobara register na karein."); return; }
        const data = { id: shopSnap.id, ...shopSnap.data() } as { id: string; name?: string; shopName?: string; status?: string; city?: string };
        const status = (data.status || "pending").toLowerCase();
        if (status === "live") { router.replace("/shop"); return; }
        setExistingShop(data);
        setRegistrationBlocked(false);
      } catch (error) {
        console.error("Shop registration pre-check failed:", error);
        if (!cancelled) {
          // If Firebase cannot verify whether an old registration exists, never invite a duplicate registration.
          setRegistrationBlocked(true);
          setMessage("Purani registration verify nahi ho saki: " + (error instanceof Error ? error.message : "Firebase permission/network error") + (ownerLockFound ? " Aapka purana owner lock mila hai; dobara register na karein." : " Admin se pehle purani registration check karayein; dobara register na karein."));
        }
      } finally {
        if (!cancelled) setCheckingRegistration(false);
      }
    }
    void checkExistingRegistration();
    return () => { cancelled = true; };
  }, [user, router]);

  async function chooseImage(file: File | undefined, kind: "logo" | "banner") {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setMessage("कृपया PNG, JPG या WebP image चुनें।"); return; }
    setImageBusy(kind); setMessage("");
    try {
      const data = await compressImageToWebP(file, { maxDimension: kind === "logo" ? 500 : 1200, maxBytes: kind === "logo" ? 90 * 1024 : 220 * 1024, initialQuality: 0.84 });
      if (kind === "logo") setLogoUrl(data); else setBannerUrl(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Image upload could not be completed.");
    } finally { setImageBusy(""); }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !db) return;
    setBusy(true); setMessage("");
    let registrationStage = "checking existing shop registration";
    try {
      const existingLock = await getDoc(doc(db, "shopOwnerLocks", user.uid));
      if (existingLock.exists()) {
        const existingShopId = String(existingLock.data().shopId || "");
        if (!existingShopId) throw new Error("Your registration lock exists without a shop ID. Please contact Admin.");
        const existingShopSnap = await getDoc(doc(db, "shops", existingShopId));
        if (existingShopSnap.exists()) {
          const data = { id: existingShopSnap.id, ...existingShopSnap.data() } as { id: string; name?: string; shopName?: string; status?: string; city?: string };
          if ((data.status || "pending").toLowerCase() === "live") { router.replace("/shop"); return; }
          setExistingShop(data);
          setMessage("Aapki purani registration mil gayi. Neeche status dekhein ya details edit karein.");
          return;
        }
        throw new Error("Your registration lock exists but its shop record was not found. Please contact Admin.");
      }
      const legacyOwned = await getDocs(query(collection(db, "shops"), where("ownerUid", "==", user.uid), limit(1)));
      if (!legacyOwned.empty) {
        const legacyShop = legacyOwned.docs[0];
        const data = { id: legacyShop.id, ...legacyShop.data() } as { id: string; name?: string; shopName?: string; status?: string; city?: string };
        setExistingShop(data);
        setMessage("Aapki purani shop registration mil gayi. Naya registration banane ke bajaye purani shop ka dashboard kholein.");
        return;
      }
      registrationStage = "saving shop details and owner lock";
      const shopRef = doc(collection(db, "shops"));
      const lockRef = doc(db, "shopOwnerLocks", user.uid);
      const privateRef = doc(db, "shopPrivate", shopRef.id);
      const batch = writeBatch(db);
      // Public shop data must not contain owner identity fields. The deployed
      // Firestore rules require private owner identity and the owner lock to be
      // created atomically with the pending shop.
      batch.set(shopRef, {
        name: name.trim(), shopName: name.trim(), category,
        phone: phone.trim(), city: city.trim(), address: address.trim(),
        description: description.trim(), logoUrl, bannerUrl,
        status: "pending", createdAt: serverTimestamp()
      });
      batch.set(lockRef, { ownerUid: user.uid, shopId: shopRef.id, createdAt: serverTimestamp() });
      batch.set(privateRef, {
        shopId: shopRef.id,
        ownerUid: user.uid,
        ownerName: user.displayName || "",
        ownerEmail: user.email || "",
        createdAt: serverTimestamp()
      });
      await batch.commit();
      const adminMessage = "🆕 MY SHOP Registration\\nShop: " + name.trim() + "\\nCategory: " + category + "\\nOwner: " + (user.displayName || "Not provided") + "\\nMobile: " + phone.trim() + "\\nCity: " + city.trim() + "\\nAddress: " + address.trim() + "\\nEmail: " + (user.email || "Not provided") + "\\nStatus: Pending Admin Approval\\nShop ID: " + shopRef.id;
      window.open("https://wa.me/917517260192?text=" + encodeURIComponent(adminMessage), "_blank", "noopener,noreferrer");
      setExistingShop({ id: shopRef.id, name: name.trim(), shopName: name.trim(), status: "pending", city: city.trim() });
      setMessage("Registration Admin ko review ke liye bhej di gayi hai. Approval ke baad dashboard khulega.");
      return;
      setName(""); setPhone(""); setCity(""); setAddress(""); setDescription(""); setLogoUrl(""); setBannerUrl("");
    } catch (error) {
      console.error("Shop registration failed at stage:", registrationStage, error);
      const code = error && typeof error === "object" && "code" in error ? String((error as { code?: unknown }).code || "") : "";
      setMessage("Registration failed while " + registrationStage + ": " + (code || (error instanceof Error ? error.message : "Unknown error")));
    } finally { setBusy(false); }
  }

  return <main className="register-page">
    <div className="register-topbar">
      <Link href="/" className="register-back">← Back to marketplace</Link>
      <span className="register-brand"><span>🍦</span> MY SHOP</span>
      <span className="register-top-tag">PARTNER WITH US</span>
    </div>
    <section className="register-hero">
      <div className="register-hero-copy">
        <span className="register-badge">🍨 SHOP PARTNER PROGRAM</span>
        <h1>Apni dukaan ko <em>MY SHOP</em> par register karein!</h1>
        <p>Kisi bhi tarah ki dukaan register karein. Admin details check karke approve karega; approval ke baad aapka alag dashboard khulega.</p>
        <div className="register-benefits"><span>🏪 सभी प्रकार की दुकानें</span><span>✓ Admin Approval</span><span>📲 WhatsApp Billing</span></div>
      </div>
      <div className="register-hero-art" aria-hidden="true"><span className="register-spark spark-one">✦</span><span className="register-spark spark-two">✧</span><div className="register-scoop">🍦</div><div className="register-art-caption">Your shop, more visible!</div></div>
    </section>
    <section className="register-card">
      <div className="register-card-heading"><div><span className="register-step">01 / SHOP DETAILS</span><h2>Register your shop</h2><p>Bas kuch details bhariye — baaki hum sambhal lenge!</p></div><span className="register-card-icon">🏪</span></div>
      {!user ? <div className="register-signin"><p>Registration shuru karne ke liye apne Google account se sign in karein.</p><button className="register-submit" onClick={() => auth && signInWithPopup(auth, googleProvider).catch((e) => setMessage(e.message))}> <span>G</span> Continue with Google</button></div> :
      checkingRegistration ? <div className="register-signin"><p>Aapki purani shop registration check ho rahi hai…</p></div> :
      existingShop ? <div className="register-signin register-existing-status">
        <div className="register-signed-in"><span>✓</span><div><small>Existing registration</small><strong>{existingShop.name || existingShop.shopName || "Your shop"}</strong></div></div>
        <h3>Registration status</h3>
        <p><strong className={"admin-status " + ((existingShop.status || "pending").toLowerCase())}>{(existingShop.status || "pending").toUpperCase()}</strong></p>
        <p>{(existingShop.status || "pending").toLowerCase() === "rejected"
          ? "Aapki registration reject hui hai. Zaroori details sudharne ke liye edit karein ya Admin se sampark karein."
          : (existingShop.status || "pending").toLowerCase() === "inactive"
            ? "Aapki shop filhaal inactive hai. Admin se sampark karein."
            : "Aapki shop registration Admin ke paas review ke liye bheji gayi hai. Approval ke baad dashboard khulega."}</p>
        <div className="register-status-actions">
          <Link href="/shop#shop-profile" className="admin-primary role-link">✏️ Edit registration details</Link>
          <Link href="/shop?payment=1" className="admin-secondary role-link">Open payment & registration status →</Link>
        </div>
      </div> :
      registrationBlocked ? <div className="register-signin register-existing-status">
        <h3>पुरानी दुकान की जाँच जारी है</h3>
        <p>{message || "आपकी पुरानी दुकान का owner lock मिल गया है। कृपया दोबारा रजिस्ट्रेशन न करें। Admin से रिकॉर्ड की जाँच कराएँ।"}</p>
        <Link href="/shop" className="admin-primary role-link">Shop Dashboard खोलें</Link>
      </div> :
      <form className="register-form register-form-color" onSubmit={submit}>
        <div className="register-signed-in"> <span>✓</span><div><small>Signed in as</small><strong>{user.email}</strong></div></div>
        <div className="register-fields">
          <label><span>🏷️ Shop name</span><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="दुकान का नाम" /></label>
          <label><span>🏷️ Shop category</span><select required value={category} onChange={(e) => setCategory(e.target.value)}><option>General Store</option><option>Grocery / किराना</option><option>Medical / Pharmacy</option><option>Clothing / कपड़े</option><option>Electronics</option><option>Restaurant / Hotel</option><option>Ice Cream / Dairy</option><option>Salon / Beauty</option><option>Hardware</option><option>Mobile Shop</option><option>Other</option></select></label>
          <label><span>📱 Mobile number</span><input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your shop contact number" /></label>
          <label><span>📍 City</span><input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" /></label>
          <label className="register-field-wide"><span>🗺️ Full address</span><input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Shop number, area, landmark..." /></label>
          <label className="register-field-wide"><span>💬 About your shop <small>(optional)</small></span><textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="अपनी दुकान के बारे में लिखें..." rows={3} /></label>
          <div className="register-field-wide register-image-fields">
            <label><span>🖼️ Shop logo <small>(optional)</small></span><input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!imageBusy || busy} onChange={(e) => void chooseImage(e.target.files?.[0], "logo")} />{imageBusy === "logo" && <small>Logo compress ho raha hai…</small>}{logoUrl && <img className="register-image-preview" src={logoUrl} alt="Shop logo preview" />} {logoUrl && <button type="button" className="admin-secondary small" onClick={() => setLogoUrl("")}>Logo remove</button>}</label>
            <label><span>🌄 Shop banner <small>(optional)</small></span><input type="file" accept="image/png,image/jpeg,image/webp" disabled={!!imageBusy || busy} onChange={(e) => void chooseImage(e.target.files?.[0], "banner")} />{imageBusy === "banner" && <small>Banner compress ho raha hai…</small>}{bannerUrl && <img className="register-image-preview register-banner-preview" src={bannerUrl} alt="Shop banner preview" />} {bannerUrl && <button type="button" className="admin-secondary small" onClick={() => setBannerUrl("")}>Banner remove</button>}</label>
            <small>Images automatically WebP mein compress hongi. Logo max 90 KB aur banner max 220 KB. Firebase Storage ki zaroorat nahi.</small>
          </div>
        </div>
        <button className="register-submit" disabled={busy || !!imageBusy}>{busy ? "सेव हो रहा है…" : "Registration Submit करें"}</button>
        <p className="register-approval-note">🔒 Submit करने पर जानकारी Admin Dashboard और WhatsApp पर जाएगी। Admin Approval के बाद ही Shop Dashboard खुलेगा.</p>
      </form>}
      {message && <p className="admin-success register-message" role="status">{message}</p>}
    </section>
    <footer className="register-footer">MY SHOP · सभी दुकानों के लिए <b>🏪</b></footer>
  </main>;
}
