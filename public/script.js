/*********************************
 FIREBASE CONFIG (PASTE YOUR REAL ONE)
**********************************/
const firebaseConfig = {
  apiKey: "AIzaSyBKZrcYuGNRShgWqU3K47FSe5ML-tEEAnQ",
  authDomain: "foodresq-10e43.firebaseapp.com",
  projectId: "foodresq-10e43",
  storageBucket: "foodresq-10e43.firebasestorage.app",
  messagingSenderId: "484868330164",
  appId: "1:484868330164:web:7de3875fff45f61cf33de1",
  measurementId: "G-BC0LFR71RQ"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

/*********************************
 GLOBAL STATE
**********************************/
let currentUserRole = "";

/*********************************
 AUTH STATE HANDLER (SAFE & FINAL)
**********************************/
auth.onAuthStateChanged(user => {
  const isDashboard = window.location.pathname.includes("dashboard");

  // ❌ Not logged in but trying dashboard
  if (!user && isDashboard) {
    window.location.replace("index.html");
    return;
  }

  // ✅ Logged in & on dashboard
  if (user && isDashboard) {
    db.collection("users").doc(user.uid).get()
      .then(doc => {
        if (!doc.exists) return;

        currentUserRole = doc.data().role;

        const welcome = document.getElementById("welcomeText");
        if (welcome) {
          welcome.innerText = `Welcome, ${currentUserRole.toUpperCase()}`;
        }

        const providerSection = document.getElementById("providerSection");
        if (providerSection && currentUserRole !== "provider") {
          providerSection.style.display = "none";
        }

        loadFoodList(); // 🔥 IMPORTANT
      })
      .catch(err => console.error(err));
  }
});

/*********************************
 SIGNUP
**********************************/
function signup() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const role = document.getElementById("role").value;

  auth.createUserWithEmailAndPassword(email, password)
    .then(cred => {
      return db.collection("users").doc(cred.user.uid).set({
        email,
        role
      });
    })
    .then(() => {
      setTimeout(() => {
        window.location.replace("dashboard.html");
      }, 300);
    })
    .catch(err => alert(err.message));
}

/*********************************
 LOGIN
**********************************/
function login() {
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  auth.signInWithEmailAndPassword(email, password)
    .then(() => {
      setTimeout(() => {
        window.location.replace("dashboard.html");
      }, 300);
    })
    .catch(err => alert(err.message));
}

/*********************************
 LOGOUT
**********************************/
function logout() {
  auth.signOut().then(() => {
    window.location.replace("index.html");
  });
}

/*********************************
 AI EXPIRY LOGIC
**********************************/
function predictExpiry(hours) {
  if (hours <= 4) return "Safe";
  if (hours <= 8) return "Near Expiry";
  return "Expired";
}

/*********************************
 ADD FOOD (PROVIDER)
**********************************/
function addFood() {
  const foodType = document.getElementById("foodType").value;
  const quantity = document.getElementById("quantity").value;
  const time = Number(document.getElementById("time").value);
  const contact = document.getElementById("contact").value;

  if (!foodType || !quantity || !time || !contact) {
    alert("Please fill all fields");
    return;
  }

  const status = predictExpiry(time);
  if (status === "Expired") {
    alert("Food expired ❌");
    return;
  }

  navigator.geolocation.getCurrentPosition(pos => {
    db.collection("foods").add({
      food: foodType,
      quantity,
      status,
      contact,
      accepted: false,
      location: {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude
      },
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
      alert("Food posted successfully 🍱");
    });
  }, () => {
    alert("Location permission is required");
  });
}

/*********************************
 LOAD FOOD LIST (NGO VIEW)
**********************************/
function loadFoodList() {
  const foodList = document.getElementById("foodList");
  if (!foodList) return;

  db.collection("foods")
    .where("accepted", "==", false)
    .onSnapshot(snapshot => {
      foodList.innerHTML = "";

      if (snapshot.empty) {
        foodList.innerHTML = "<li>No food available right now</li>";
        return;
      }

      snapshot.forEach(doc => {
        const food = doc.data();

        foodList.innerHTML += `
          <li style="margin-bottom:15px; padding:10px; border:1px solid #ccc; border-radius:6px;">
            <strong>🍱 Food:</strong> ${food.food}<br>
            <strong>Quantity:</strong> ${food.quantity}<br>
            <strong>Status:</strong> ${food.status}<br>
            <strong>Contact:</strong> ${food.contact}<br>

            ${
              food.location
                ? `<a href="https://www.openstreetmap.org/?mlat=${food.location.lat}&mlon=${food.location.lng}#map=18/${food.location.lat}/${food.location.lng}"
                     target="_blank">🗺️ View Pickup Location</a><br>`
                : ""
            }

            ${
              currentUserRole === "ngo"
                ? `<button onclick="acceptFood('${doc.id}')">Accept Food</button>`
                : ""
            }
          </li>
        `;
      });
    });
}

/*********************************
 ACCEPT FOOD (NGO)
**********************************/
function acceptFood(id) {
  db.collection("foods").doc(id).update({
    accepted: true
  }).then(() => {
    alert("Food accepted ✅");
  });
}
