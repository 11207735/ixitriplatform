"use client";
import { useState } from "react";
import { Mail, Flower2, Sparkles } from "lucide-react";
export function Newsletter() {
  const [message, setMessage] = useState("");
  return (
    <div className="pw-newsletter-copy">
      <h2>Join the IXITRI Circle</h2>
      <p>
        Discover new designs, creative inspiration, and stories worth keeping.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setMessage("Preview only — your email has not been subscribed.");
        }}
      >
        <label className="mp-sr" htmlFor="circle-email">
          Your email address
        </label>
        <input
          id="circle-email"
          type="email"
          placeholder="Your email address"
          required
          aria-describedby="circle-preview"
        />
        <button type="submit">JOIN THE CIRCLE</button>
      </form>
      <p id="circle-preview" className="pw-preview" role="status">
        {message || "Newsletter preview · subscriptions are not connected yet."}
      </p>
      <div className="pw-circle-benefits">
        <span>
          <Flower2 />
          Creative inspiration
        </span>
        <span>
          <Sparkles />
          New collections
        </span>
        <span>
          <Mail />
          Thoughtful stories
        </span>
      </div>
    </div>
  );
}
