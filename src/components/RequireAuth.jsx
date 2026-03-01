import { useEffect, useState } from "react";
import { auth } from "../firebase";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";

function RequireAuth({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      setUser(u);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  if (!user) {
    return (
      <div style={{ padding: "40px" }}>
        <h2>Admin Login Required</h2>
        <button onClick={handleLogin}>
          Sign in with Google
        </button>
      </div>
    );
  }

  return children;
}

export default RequireAuth;