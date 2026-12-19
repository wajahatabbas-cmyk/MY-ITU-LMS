
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";


// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyAxTZKSjFYHHwcTt8Hh4vZ1VnyxtCzYlwY",
    authDomain: "my-itu-lms.firebaseapp.com",
    projectId: "my-itu-lms",
    storageBucket: "my-itu-lms.firebasestorage.app",
    messagingSenderId: "18048893169",
    appId: "1:18048893169:web:edc04294e4befd28a76950",
    measurementId: "G-Y342D6RREG"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


// HTML Elements
const auth_section = document.getElementById("auth_section");
const login_section = document.getElementById("login_section");
const register_section = document.getElementById("register_section");

const dashboard_section = document.getElementById("dashboard_section");
const dashboard_home = document.getElementById("dashboard_home");
const courses_section = document.getElementById("courses_section");
const assignments_section = document.getElementById("assignments_section");

const show_register = document.getElementById("show_register");
const show_login = document.getElementById("show_login");

const login_form = document.getElementById("login_form");
const register_form = document.getElementById("register_form");

const login_email = document.getElementById("login_email");
const login_password = document.getElementById("login_password");

const register_name = document.getElementById("register_name");
const register_email = document.getElementById("register_email");
const register_password = document.getElementById("register_password");

const logout_button = document.getElementById("logout_button");

const dashboard_nav = document.getElementById("dashboard_nav");
const courses_nav = document.getElementById("courses_nav");
const assignments_nav = document.getElementById("assignments_nav");

const welcome_user = document.getElementById("welcome_user");
const auth_message = document.getElementById("auth_message");
const dashboard_message = document.getElementById("dashboard_message");

const courses_list = document.getElementById("courses_list");
const assignments_list = document.getElementById("assignments_list");


// Show Registration Form
show_register.addEventListener("click", function () {
    login_section.hidden = true;
    register_section.hidden = false;
    auth_message.textContent = "";
});


// Show Login Form
show_login.addEventListener("click", function () {
    register_section.hidden = true;
    login_section.hidden = false;
    auth_message.textContent = "";
});


// Register Student
register_form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = register_name.value.trim();
    const email = register_email.value.trim();
    const password = register_password.value;

    try {
        const user_credential =
            await createUserWithEmailAndPassword(auth, email, password);

        await updateProfile(user_credential.user, {
            displayName: name
        });

        await addDoc(collection(db, "students"), {
            uid: user_credential.user.uid,
            name: name,
            email: email
        });

        register_form.reset();
        auth_message.textContent = "Registration successful!";

    } catch (error) {
        auth_message.textContent = error.message;
    }
});


// Login Student
login_form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = login_email.value.trim();
    const password = login_password.value;

    try {
        await signInWithEmailAndPassword(auth, email, password);
        login_form.reset();

    } catch (error) {
        auth_message.textContent = error.message;
    }
});


// Logout Student
logout_button.addEventListener("click", async function () {
    try {
        await signOut(auth);
    } catch (error) {
        dashboard_message.textContent = error.message;
    }
});


// Dashboard Navigation
dashboard_nav.addEventListener("click", function () {
    dashboard_home.hidden = false;
    courses_section.hidden = true;
    assignments_section.hidden = true;
    dashboard_message.textContent = "";
});


// Courses Navigation
courses_nav.addEventListener("click", async function () {
    dashboard_home.hidden = true;
    courses_section.hidden = false;
    assignments_section.hidden = true;
    dashboard_message.textContent = "";

    await load_courses();
});


// Assignments Navigation
assignments_nav.addEventListener("click", async function () {
    dashboard_home.hidden = true;
    courses_section.hidden = true;
    assignments_section.hidden = false;
    dashboard_message.textContent = "";

    await load_assignments();
});


// Load Courses from Firestore
async function load_courses() {
    courses_list.innerHTML = "";

    try {
        const snapshot = await getDocs(collection(db, "courses"));

        if (snapshot.empty) {
            courses_list.textContent = "No courses available.";
            return;
        }

        snapshot.forEach(function (course_document) {
            const course = course_document.data();

            const card = document.createElement("div");
            card.className = "course_card";

            const heading = document.createElement("h3");
            heading.textContent = course.courseName || "Untitled Course";

            const code = document.createElement("p");
            code.textContent = "Course Code: " + (course.courseCode || "");

            const description = document.createElement("p");
            description.textContent = course.description || "";

            card.appendChild(heading);
            card.appendChild(code);
            card.appendChild(description);

            courses_list.appendChild(card);
        });

    } catch (error) {
        courses_list.textContent = error.message;
    }
}


// Mark Assignment as Completed
async function mark_completed(assignment_id, button) {
    const user = auth.currentUser;

    if (!user) {
        dashboard_message.textContent = "Please log in first.";
        return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
        await addDoc(collection(db, "assignment_completions"), {
            uid: user.uid,
            assignmentId: assignment_id,
            completed: true
        });

        await load_assignments();

    } catch (error) {
        button.disabled = false;
        button.textContent = "Mark as Completed";
        dashboard_message.textContent = error.message;
    }
}


// Load Assignments from Firestore
async function load_assignments() {
    assignments_list.innerHTML = "";

    try {
        const user = auth.currentUser;

        if (!user) {
            assignments_list.textContent = "Please log in first.";
            return;
        }

        const assignment_snapshot =
            await getDocs(collection(db, "assignments"));

        const completion_query = query(
            collection(db, "assignment_completions"),
            where("uid", "==", user.uid)
        );

        const completion_snapshot = await getDocs(completion_query);

        const completed_ids = [];

        completion_snapshot.forEach(function (completion_document) {
            const completion = completion_document.data();

            if (completion.completed === true) {
                completed_ids.push(completion.assignmentId);
            }
        });

        if (assignment_snapshot.empty) {
            assignments_list.textContent = "No assignments available.";
            return;
        }

        assignment_snapshot.forEach(function (assignment_document) {
            const assignment = assignment_document.data();
            const assignment_id = assignment_document.id;

            const card = document.createElement("div");
            card.className = "assignment_card";

            const heading = document.createElement("h3");
            heading.textContent = assignment.title || "Untitled Assignment";

            const description = document.createElement("p");
            description.textContent = assignment.description || "";

            const course = document.createElement("p");
            course.textContent = "Course: " + (assignment.courseCode || "");

            const status = document.createElement("p");

            const is_completed = completed_ids.includes(assignment_id);

            status.textContent = is_completed
                ? "Completed"
                : "Not Completed";

            card.appendChild(heading);
            card.appendChild(description);
            card.appendChild(course);
            card.appendChild(status);

            if (!is_completed) {
                const complete_button = document.createElement("button");

                complete_button.textContent = "Mark as Completed";

                complete_button.addEventListener("click", function () {
                    mark_completed(assignment_id, complete_button);
                });

                card.appendChild(complete_button);
            }

            assignments_list.appendChild(card);
        });

    } catch (error) {
        assignments_list.textContent = error.message;
    }
}


// Check Authentication Status
onAuthStateChanged(auth, function (user) {
    if (user) {
        auth_section.hidden = true;
        dashboard_section.hidden = false;

        welcome_user.textContent =
            "Welcome, " + (user.displayName || user.email) + "!";

    } else {
        auth_section.hidden = false;
        dashboard_section.hidden = true;

        login_section.hidden = false;
        register_section.hidden = true;
    }
});
