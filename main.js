
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
    import {
      getDatabase,
      ref,
      set,
      push,
      onChildAdded,
      onValue,
      serverTimestamp,
      query,
      orderByChild
    } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

    // 1. FIREBASE CONFIG  -----------------------------
    // Replace this object with your real Firebase config
    const firebaseConfig = {
  apiKey: "AIzaSyA1PmHoyj8lvXVP3xXsEPJOIRddvc8l434",
  authDomain: "sells-6673f.firebaseapp.com",
  databaseURL: "https://sells-6673f-default-rtdb.firebaseio.com",
  projectId: "sells-6673f",
  storageBucket: "sells-6673f.firebasestorage.app",
  messagingSenderId: "316532466588",
  appId: "1:316532466588:web:2385d01e311521d42bde59"
};
    const app = initializeApp(firebaseConfig);
    const db = getDatabase(app);

    // 2. DOM ELEMENTS  -----------------------------
    const nicknameInput = document.getElementById("nicknameInput");
    const roomInput = document.getElementById("roomInput");
    const joinBtn = document.getElementById("joinBtn");

    const urlInput = document.getElementById("urlInput");
    const goBtn = document.getElementById("goBtn");
    const browserFrame = document.getElementById("browserFrame");
    const browserPlaceholder = document.getElementById("browserPlaceholder");

    const chatMessages = document.getElementById("chatMessages");
    const chatInput = document.getElementById("chatInput");
    const sendBtn = document.getElementById("sendBtn");
    const statusText = document.getElementById("statusText");

    // 3. STATE  ------------------------------------
    let currentRoomId = null;
    let nickname = null;

    // 4. HELPERS  ----------------------------------
    function normalizeUrl(raw) {
      const trimmed = raw.trim();
      if (!trimmed) return "";
      if (!/^https?:\/\//i.test(trimmed)) {
        return "https://" + trimmed;
      }
      return trimmed;
    }

    function setConnectedUI(connected) {
      urlInput.disabled = !connected;
      goBtn.disabled = !connected;
      chatInput.disabled = !connected;
      sendBtn.disabled = !connected;

      statusText.textContent = connected
        ? `Connected: room ${currentRoomId}`
        : "Not connected";
    }

    function scrollChatToBottom() {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // 5. JOIN ROOM  --------------------------------
    joinBtn.addEventListener("click", () => {
      const nickVal = nicknameInput.value.trim();
      const roomVal = roomInput.value.trim();

      if (!nickVal || !roomVal) {
        alert("Enter both nickname and room ID.");
        return;
      }

      nickname = nickVal;
      currentRoomId = roomVal;

      // Listen for shared URL
      const urlRef = ref(db, `rooms/${currentRoomId}/currentUrl`);
      onValue(urlRef, (snapshot) => {
        const sharedUrl = snapshot.val();
        if (sharedUrl) {
          browserPlaceholder.style.display = "none";
          browserFrame.style.display = "block";
          browserFrame.src = sharedUrl;
          urlInput.value = sharedUrl;
        }
      });

      // Listen for chat messages
      const messagesRef = query(
        ref(db, `rooms/${currentRoomId}/messages`),
        orderByChild("timestamp")
      );
      onChildAdded(messagesRef, (snap) => {
        const msg = snap.val();
        if (!msg) return;

        const isMe = msg.nickname === nickname;
        const wrapper = document.createElement("div");

        const meta = document.createElement("div");
        meta.className = "chat-meta";
        meta.textContent = `${msg.nickname || "Anon"} · ${
          msg.timeString || ""
        }`;

        const bubble = document.createElement("div");
        bubble.className = "chat-message" + (isMe ? " me" : "");
        bubble.textContent = msg.text || "";

        wrapper.appendChild(meta);
        wrapper.appendChild(bubble);
        chatMessages.appendChild(wrapper);
        scrollChatToBottom();
      });

      setConnectedUI(true);
    });

    // 6. SHARED BROWSING  -------------------------
    goBtn.addEventListener("click", () => {
      if (!currentRoomId) return;

      const url = normalizeUrl(urlInput.value);
      if (!url) {
        alert("Enter a valid URL.");
        return;
      }

      // Note: many sites block iframe embedding with X-Frame-Options.
      // That is a browser security rule, not a bug in your code.
      browserPlaceholder.style.display = "none";
      browserFrame.style.display = "block";
      browserFrame.src = url;

      const urlRef = ref(db, `rooms/${currentRoomId}/currentUrl`);
      set(urlRef, url);
    });

    urlInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        goBtn.click();
      }
    });

    // 7. CHAT  ------------------------------------
    function sendChatMessage() {
      if (!currentRoomId || !nickname) return;

      const text = chatInput.value.trim();
      if (!text) return;

      const now = new Date();
      const timeString = now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      });

      const messagesRef = ref(db, `rooms/${currentRoomId}/messages`);
      const newMsgRef = push(messagesRef);

      set(newMsgRef, {
        nickname,
        text,
        timestamp: Date.now(),
        timeString
      });

      chatInput.value = "";
    }

    sendBtn.addEventListener("click", sendChatMessage);

    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendChatMessage();
      }
    });

    // 8. Initial UI state
    setConnectedUI(false);