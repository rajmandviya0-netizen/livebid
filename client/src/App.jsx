import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:4000");

export default function App() {
  const [connected, setConnected] = useState(false);
  const [auctions, setAuctions] = useState([]);
  const [title, setTitle] = useState("");
  const [startPrice, setStartPrice] = useState("");
  const [minutes, setMinutes] = useState("");

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("auctions:list", (list) => setAuctions(list));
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
      {auctions.length === 0 && <p>No auctions yet.</p>}
      {auctions.map((a) => (
        <div key={a.id} style={{ border: "1px solid gray", margin: 8, padding: 8 }}>
          <b>{a.title}</b> - current bid: ₹{a.currentBid}
        </div>
      ))}
    </div>
  );
}