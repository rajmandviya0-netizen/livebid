const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:5173" },
});

// all auctions live here (in memory for now)
let auctions = [];

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // send existing auctions to the new user
  socket.emit("auctions:list", auctions);

  // create auction
  socket.on("auction:create", (data) => {
    const auction = {
      id: Date.now().toString(),
      title: data.title,
      startPrice: Number(data.startPrice),
      currentBid: Number(data.startPrice),
      highestBidder: null,
      endsAt: Date.now() + Number(data.minutes) * 60 * 1000,
    };
    auctions.push(auction);
    io.emit("auctions:list", auctions); // tell everyone
    console.log("Auction created:", auction.title);
  });

  // place bid
  socket.on("bid:place", ({ auctionId, amount, name }) => {
    const auction = auctions.find((a) => a.id === auctionId);
    const bid = Number(amount);

    if (!auction) return;
    if (Date.now() > auction.endsAt) {
      socket.emit("bid:error", "This auction has ended");
      return;
    }
    if (!(bid > auction.currentBid)) {
      socket.emit("bid:error", "Bid must be higher than ₹" + auction.currentBid);
      return;
    }

    auction.currentBid = bid;
    auction.highestBidder = (name || "").trim() || "Anonymous";
    io.emit("auctions:list", auctions); // tell everyone
    console.log("New bid on", auction.title, ":", bid, "by", auction.highestBidder);
  });

  socket.on("disconnect", () => console.log("User left:", socket.id));
});

server.listen(4000, () => console.log("Server running on port 4000"));