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
    <div className={ended ? "card ended" : "card"}>
      <h3 className="card-title">{auction.title}</h3>
      <div className="price">₹{auction.currentBid}</div>
      <div className="bidder">
        {auction.highestBidder
          ? "Highest bidder: " + auction.highestBidder
          : "No bids yet"}
      </div>

      {ended ? (
        <div className="winner">
          {auction.highestBidder
            ? "🏆 Winner: " + auction.highestBidder + " (₹" + auction.currentBid + ")"
            : "Auction ended - no bids"}
        </div>
      ) : (
        <div className="timer">⏱ Time left: {formatTime(timeLeft)}</div>
      )}

      <div className="bid-row">
        <input
          placeholder="Your bid"
          type="number"
          value={amount}
          disabled={ended}
          onChange={(e) => setAmount(e.target.value)}
        />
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
    <div className="app">
      <div className="header">
        <h1 className="title">LiveBid</h1>
        <span className={connected ? "status on" : "status off"}>
          {connected ? "● Connected" : "● Disconnected"}
        </span>
      </div>

      <div className="panel">
        <h2>Your Name</h2>
        <div className="row">
          <input
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </div>

      <div className="panel">
        <h2>Create Auction</h2>
        <div className="row">
          <input
            placeholder="Item name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            placeholder="Start price"
            type="number"
            value={startPrice}
            onChange={(e) => setStartPrice(e.target.value)}
          />
          <input
            placeholder="Minutes"
            type="number"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
          <button onClick={createAuction}>Create</button>
        </div>
      </div>

      <h2>Live Auctions</h2>
      {error && <div className="error">{error}</div>}
      {auctions.length === 0 && <p className="empty">No auctions yet.</p>}
      <div className="grid">
        {auctions.map((a) => (
          <BidBox key={a.id} auction={a} name={name} />
        ))}
      </div>
    </div>
  );
}