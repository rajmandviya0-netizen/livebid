import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:4000");

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return m + ":" + s;
}

function BidBox({ auction, name }) {
  const [amount, setAmount] = useState("");
  const [now, setNow] = useState(Date.now());

  // tick every second for the countdown
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeLeft = auction.endsAt - now;
  const ended = timeLeft <= 0;

  function placeBid() {
    if (!amount) return;
    socket.emit("bid:place", { auctionId: auction.id, amount, name });
    setAmount("");
  }

  return (
    <div style={{ border: "1px solid gray", margin: 8, padding: 8 }}>
      <b>{auction.title}</b> - current bid: ₹{auction.currentBid}
      {auction.highestBidder && <div>Highest bidder: {auction.highestBidder}</div>}

      {ended ? (
        <div style={{ marginTop: 4, color: "gold" }}>
          {auction.highestBidder
            ? "🏆 Winner: " + auction.highestBidder + " (₹" + auction.currentBid + ")"
            : "Auction ended - no bids"}
        </div>
      ) : (
        <div style={{ marginTop: 4, color: "lightgreen" }}>
          Time left: {formatTime(timeLeft)}
        </div>
      )}

      <div style={{ marginTop: 8 }}>
        <input
          placeholder="Your bid"
          type="number"
          value={amount}
          disabled={ended}
          onChange={(e) => setAmount(e.target.value)}
        />{" "}
        <button onClick={placeBid} disabled={ended}>
          Bid
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [connected, setConnected] = useState(false);
  const [auctions, setAuctions] = useState([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [startPrice, setStartPrice] = useState("");
  const [minutes, setMinutes] = useState("");

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("auctions:list", (list) => {
      setAuctions(list);
      setError("");
    });
    socket.on("bid:error", (msg) => setError(msg));
  }, []);

  function createAuction() {
    if (!title || !startPrice || !minutes) return;
    socket.emit("auction:create", { title, startPrice, minutes });
    setTitle("");
    setStartPrice("");
    setMinutes("");
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>LiveBid: {connected ? "Connected" : "Disconnected"}</h1>

      <h2>Your Name</h2>
      <input
        placeholder="Enter your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <h2>Create Auction</h2>
      <input
        placeholder="Item name"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />{" "}
      <input
        placeholder="Start price"
        type="number"
        value={startPrice}
        onChange={(e) => setStartPrice(e.target.value)}
      />{" "}
      <input
        placeholder="Minutes"
        type="number"
        value={minutes}
        onChange={(e) => setMinutes(e.target.value)}
      />{" "}
      <button onClick={createAuction}>Create</button>

      <h2>Auctions</h2>
      {error && <p style={{ color: "tomato" }}>{error}</p>}
      {auctions.length === 0 && <p>No auctions yet.</p>}
      {auctions.map((a) => (
        <BidBox key={a.id} auction={a} name={name} />
      ))}
    </div>
  );
}