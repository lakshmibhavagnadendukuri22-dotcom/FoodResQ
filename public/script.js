/*********************************
 FIREBASE CONFIG (PUT YOUR REAL ONE)
**********************************/
const firebaseConfig = {
  apiKey: "AIzaSyBKZrcYuGNRShgWqU3K47FSe5ML-tEEAnQ",
  authDomain: "foodresq-10e43.firebaseapp.com",
  projectId: "foodresq-10e43",
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

/*********************************
 GLOBAL ROLE
**********************************/
let currentUserRole = "";


auth.onAuthStateChanged(user => {
  const isDashboard = window.location.pathname.includes("dashboard");

  // Protect dashboard
  if (!user && isDashboard) {
    window.location.href = "index.html";
    return;
  }

  if (user) {
    db.collection("users").doc(user.uid).get()
      .then(doc => {
        if (!doc.exists) return;

        // STEP 5: Get role
        currentUserRole = doc.data().role;

        // STEP 5: Show role-based welcome text
        const welcome = document.getElementById("welcomeText");
        if (welcome) {
          welcome.innerText = `Welcome, ${currentUserRole.toUpperCase()}`;
        }

        // STEP 5: Provider-only section
        const providerSection = document.getElementById("providerSection");
        if (providerSection && currentUserRole !== "provider") {
          providerSection.style.display = "none";
        }
        loadFoodList();

      });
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
      window.location.href = "dashboard.html";
    })
    .catch(err => alert(err.message));
}

/*********************************
 LOGIN
**********************************/
function login() {
  auth.signInWithEmailAndPassword(
    document.getElementById("email").value,
    document.getElementById("password").value
  )
  .then(() => {
    window.location.href = "dashboard.html";
  })
  .catch(err => alert(err.message));
}

/*********************************
 LOGOUT
**********************************/
function logout() {
  auth.signOut().then(() => {
    window.location.href = "index.html";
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

  if (!foodType || !quantity || !time) {
    alert("Please fill all fields");
    return;
  }

  const status = predictExpiry(time);
  if (status === "Expired") {
    alert("❌ Food expired");
    return;
  }

  // 📍 Get current location
  navigator.geolocation.getCurrentPosition(position => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;

    const contact = document.getElementById("contact").value;

db.collection("foods").add({
  food: foodType,
  quantity: quantity,
  status: status,
  contact: contact,
  accepted: false,
  location: {
    lat: lat,
    lng: lng
  },
  createdAt: firebase.firestore.FieldValue.serverTimestamp()
});
if (!contact) {
  alert("Please provide contact details");
  return;
}


    alert("Food posted with location 📍");
  }, () => {
    alert("Location permission required to post food");
  });
}

/*********************************
 FOOD LIST + ACCEPT (NGO)
**********************************/
db.collection("foods").onSnapshot(snapshot => {
  const foodList = document.getElementById("foodList");
  if (!foodList) return;

  foodList.innerHTML += `
  <li style="margin-bottom:15px; padding:10px; border:1px solid #ccc; border-radius:5px;">
    <strong>🍱 Food:</strong> ${food.food} <br/>
    <strong>Quantity:</strong> ${food.quantity} <br/>
    <strong>Status:</strong> ${food.status} <br/>
    <strong>Posted:</strong> ${food.createdAt ? new Date(food.createdAt.seconds*1000).toLocaleString() : 'Just now'} <br/>
    ${
      currentUserRole === "ngo" && !food.accepted
        ? `<button onclick="acceptFood('${doc.id}')">Accept Food</button>`
        : food.accepted ? "✅ Accepted" : ""
    }
  </li>
`;
});

/*********************************
 ACCEPT FOOD
**********************************/
function acceptFood(id) {
  db.collection("foods").doc(id).update({
    accepted: true
  }).then(() => {
    alert("Food accepted! It will be removed from the list.");
  });
}


foodList.innerHTML += `
  <li style="margin-bottom:15px; padding:10px; border:1px solid #ccc;">
    <strong>🍱 Food:</strong> ${food.food}<br>
    <strong>Quantity:</strong> ${food.quantity}<br>
    <strong>Status:</strong> ${food.status}<br>

    ${
      food.location
        ? `<a 
            href="https://www.openstreetmap.org/?mlat=${food.location.lat}&mlon=${food.location.lng}#map=18/${food.location.lat}/${food.location.lng}"
            target="_blank">
            🗺️ View on Map
          </a><br>`
        : ""
    }

    ${
      currentUserRole === "ngo" && !food.accepted
        ? `<button onclick="acceptFood('${doc.id}')">Accept Food</button>`
        : food.accepted ? "✅ Accepted" : ""
    }
  </li>
`;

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
            <strong>Contact:</strong> ${food.contact || "Not provided"}<br>

            ${
              food.location
                ? `<a
                     href="https://www.openstreetmap.org/?mlat=${food.location.lat}&mlon=${food.location.lng}#map=18/${food.location.lat}/${food.location.lng}"
                     target="_blank">
                     🗺️ View Pickup Location
                   </a><br>`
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


<div id="providerSection">
  <h2>Add Surplus Food</h2>

  <input id="foodType" placeholder="Food Type" />
  <input id="quantity" placeholder="Quantity" />
  <input id="time" placeholder="Prepared Time (hours ago)" />
  <input id="contact" placeholder="Contact Number / Email" />

  <button onclick="addFood()">Post Food</button>
</div>

