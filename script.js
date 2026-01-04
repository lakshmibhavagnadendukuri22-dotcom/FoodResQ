// 🔥 PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "YOUR_KEY",
  authDomain: "YOUR_DOMAIN",
  projectId: "YOUR_ID",
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// AUTH
function signup() {
  auth.createUserWithEmailAndPassword(
    email.value,
    password.value
  );
}

function login() {
  auth.signInWithEmailAndPassword(
    email.value,
    password.value
  );
}

// AI EXPIRY LOGIC (simple)
function predictExpiry(hours) {
  if (hours <= 4) return "Safe";
  if (hours <= 8) return "Near Expiry";
  return "Expired";
}

// ADD FOOD
function addFood() {
  const hours = Number(time.value);
  const status = predictExpiry(hours);

  if (status === "Expired") {
    alert("❌ Food expired");
    return;
  }

  db.collection("foods").add({
    food: foodType.value,
    quantity: quantity.value,
    status: status
  });
}

// READ FOOD
db.collection("foods").onSnapshot(snapshot => {
  foodList.innerHTML = "";
  snapshot.forEach(doc => {
    foodList.innerHTML += `<li>${doc.data().food} - ${doc.data().status}</li>`;
  });
});
