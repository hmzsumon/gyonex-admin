// config/socketUrl.ts
let socketUrl = "";

if (process.env.NODE_ENV === "development") {
  socketUrl = "http://localhost:8000"; // local socket server
} else {
  socketUrl = "https://gyonex-api-4cd48039d86f.herokuapp.com"; // deployed socket server
}

export default socketUrl;
