"use client";
import {useEffect,useState} from "react";
import {onAuthStateChanged,signInWithPopup,signOut,type Auth,type User} from "firebase/auth";
import {auth,googleProvider} from "@/lib/firebase";
import {isAdminEmail} from "@/lib/admin";
import {useRouter} from "next/navigation";
export default function LoginPage(){
 const router=useRouter(); const [user,setUser]=useState<User|null>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
 useEffect(()=>{
  const currentAuth=auth;
  if(!currentAuth){setError("Firebase configuration missing. Please configure the existing MY ICE CREAM Firebase environment variables.");return;}
  const firebaseAuth: Auth = currentAuth as Auth;
  return onAuthStateChanged(firebaseAuth,async u=>{
   setUser(u);
   if(!u)return;
   if(!u.emailVerified){setError("Google account email verification required.");await signOut(firebaseAuth);return;}
   router.replace(isAdminEmail(u.email)?"/admin":"/shop");
  });
 },[router]);
 async function login(){
  const currentAuth=auth;
  if(!currentAuth)return;
  const firebaseAuth: Auth = currentAuth as Auth;
  setBusy(true);setError("");
  try{await signInWithPopup(firebaseAuth,googleProvider);}
  catch(e){setError(e instanceof Error?e.message:"Login failed.");}
  finally{setBusy(false);}
 }
 return <main className="panel-login"><section className="panel-card"><div className="panel-mark">🍦</div><p className="panel-kicker">MY ICE CREAM · PRIVATE PANEL</p><h1>Welcome back</h1><p className="panel-sub">Admin और Shopkeeper के लिए सुरक्षित लॉगिन</p>{user?<p className="panel-sub">खाता जाँचा जा रहा है: {user.email}</p>:<button onClick={login} disabled={busy||!auth}>{busy?"लॉगिन हो रहा है…":"Google से Login करें"}</button>}{error&&<p className="panel-error" role="alert">{error}</p>}<small>यहाँ ग्राहक या All Shops पेज उपलब्ध नहीं है।</small></section></main>;
}
