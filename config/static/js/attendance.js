// attendance.js - Fonctions pour la prise de présence

let cameraStream = null;
let autoCaptureInterval = null;
let isAutoCaptureEnabled = false;
let detectedStudents = [];
let recognizedStudents = [];

document.addEventListener("DOMContentLoaded", function () {
  // Initialiser les écouteurs d'événements
  initAttendanceEventListeners();

  // Initialiser la sélection du cours
  initCourseSelection();
});

// Initialiser les écouteurs d'événements
function initAttendanceEventListeners() {
  // Sélection du cours
  const selectCourse = document.getElementById("selectCourse");
  const startAttendanceBtn = document.getElementById("startAttendance");

  if (selectCourse && startAttendanceBtn) {
    selectCourse.addEventListener("change", function () {
      startAttendanceBtn.disabled = !this.value;

      if (this.value) {
        loadEnrolledStudents();
      }
    });
  }

  // Démarrer la reconnaissance
  if (startAttendanceBtn) {
    startAttendanceBtn.addEventListener("click", startRecognition);
  }

  // Toggle de la caméra
  const toggleCameraBtn = document.getElementById("toggleCamera");
  if (toggleCameraBtn) {
    toggleCameraBtn.addEventListener("click", toggleCamera);
  }

  // Toggle de la capture automatique
  const toggleAutoCaptureBtn = document.getElementById("toggleAutoCapture");
  if (toggleAutoCaptureBtn) {
    toggleAutoCaptureBtn.addEventListener("click", toggleAutoCapture);
  }

  // Sauvegarder la présence
  const saveAttendanceBtn = document.getElementById("saveAttendance");
  if (saveAttendanceBtn) {
    saveAttendanceBtn.addEventListener("click", saveAttendance);
  }
}

// Initialiser la sélection du cours
async function initCourseSelection() {
  // Remplir la liste des cours
  try {
    const response = await fetch("/attendance/courses/", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCSRFToken(),
      },
    });

    // Vérifier que la réponse est valide
    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status}`);
    }

    // Attendre le JSON (ajouter await)
    const data = await response.json();
    const courses = data.courses;

    const selectCourse = document.getElementById("selectCourse");
    if (selectCourse) {
      courses.forEach((course) => {
        const option = document.createElement("option");
        option.value = course.id;
        option.textContent = `${course.course_name} (${course.course_code})`;
        selectCourse.appendChild(option);
      });
    }
  } catch (e) {
    console.error("Erreur lors du chargement des cours:", e);
    // Afficher un message d'erreur à l'utilisateur
    const selectCourse = document.getElementById("selectCourse");
    if (selectCourse) {
      selectCourse.innerHTML = '<option value="">Erreur de chargement</option>';
    }
  }
}

// Charger les étudiants inscrits pour un cours
async function loadEnrolledStudents(courseId) {
  try {
    const response = await fetch("/attendance/students/", {
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCSRFToken(),
      },
    });

    if (!response.ok) {
      throw new Error("Erreur chargement étudiants");
    }

    const data = await response.json();
    renderEnrolledStudents(data.students);
    console.log("Étudiants reçus:", data.students);

  } catch (error) {
    console.error("Erreur étudiants:", error);
  }
}


// Rendre la liste des étudiants inscrits
function renderEnrolledStudents(students) {
  const tbody = document.querySelector("#enrolledStudents tbody");
  if (!tbody) return;

  tbody.innerHTML = "";

  students.forEach((student) => {
    const avatar = generateAvatar(
      `${student.first_name} ${student.last_name}`
    );

    const row = document.createElement("tr");
    row.dataset.studentId = student_id; // 🔥 ID BACKEND
    console.log("Render étudiants:", students.length);

    row.innerHTML = `
      <td>
        <div class="d-flex align-items-center">
          <div class="student-avatar me-2" style="background-color: ${avatar.color}">
            ${avatar.initials}
          </div>
          <div class="fw-bold">
            ${student.first_name} ${student.last_name}
          </div>
        </div>
      </td>
      <td>${student.student_number}</td>
      <td>
        <span class="status-badge status-pending">
          En attente
        </span>
      </td>
      <td>--:--</td>
      <td>--</td>
      <td>
        <div class="btn-group btn-group-sm">
          <button class="btn btn-outline-success"
            onclick="markAsPresent(${student.student_id})">
            <i class="fas fa-check"></i>
          </button>
          <button class="btn btn-outline-warning"
            onclick="markAsLate(${student.student_id})">
            <i class="fas fa-clock"></i>
          </button>
          <button class="btn btn-outline-danger"
            onclick="markAsAbsent(${student.student_id})">
            <i class="fas fa-times"></i>
          </button>
        </div>
      </td>
    `;

    tbody.appendChild(row);
  });
}


// Obtenir le texte du statut
function getStatusText(status) {
  const statusMap = {
    pending: "En attente",
    present: "Présent",
    late: "En retard",
    absent: "Absent",
  };

  return statusMap[status] || status;
}

// Démarrer la reconnaissance
async function startRecognition() {
  try {
    // Démarrer la caméra
    await startCamera();

    // Activer les boutons
    document.getElementById("toggleCamera").disabled = false;
    document.getElementById("toggleAutoCapture").disabled = false;

    // Mettre à jour le statut
    updateCameraStatus("active", "Caméra active - Prêt pour la reconnaissance");

    // Démarrer la capture automatique
    toggleAutoCapture();

    showNotification("Reconnaissance faciale démarrée", "success");
  } catch (error) {
    console.error("Erreur de démarrage:", error);
    showNotification("Impossible de démarrer la reconnaissance", "error");
  }
}

// Démarrer la caméra
async function startCamera() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });

    const cameraElement = document.getElementById("attendanceCamera");
    if (cameraElement) {
      cameraElement.srcObject = cameraStream;
    }

    return cameraStream;
  } catch (error) {
    throw new Error("Erreur d'accès à la caméra: " + error.message);
  }
}

// Arrêter la caméra
function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  const cameraElement = document.getElementById("attendanceCamera");
  if (cameraElement) {
    cameraElement.srcObject = null;
  }

  updateCameraStatus("inactive", "Caméra arrêtée");
}

// Toggle de la caméra
function toggleCamera() {
  const toggleBtn = document.getElementById("toggleCamera");

  if (cameraStream) {
    stopCamera();
    toggleBtn.innerHTML = '<i class="fas fa-video"></i>';
    toggleBtn.classList.remove("btn-danger");
    toggleBtn.classList.add("btn-outline-primary");
  } else {
    startCamera();
    toggleBtn.innerHTML = '<i class="fas fa-video-slash"></i>';
    toggleBtn.classList.remove("btn-outline-primary");
    toggleBtn.classList.add("btn-danger");
  }
}

// Toggle de la capture automatique
function toggleAutoCapture() {
  const toggleBtn = document.getElementById("toggleAutoCapture");

  if (isAutoCaptureEnabled) {
    // Arrêter la capture automatique
    clearInterval(autoCaptureInterval);
    autoCaptureInterval = null;
    isAutoCaptureEnabled = false;

    toggleBtn.classList.remove("btn-success");
    toggleBtn.classList.add("btn-outline-success");

    showNotification("Capture automatique désactivée", "info");
  } else {
    // Démarrer la capture automatique
    isAutoCaptureEnabled = true;
    autoCaptureInterval = setInterval(captureAndProcessFrame, 3000); // Toutes les 3 secondes

    toggleBtn.classList.remove("btn-outline-success");
    toggleBtn.classList.add("btn-success");

    showNotification("Capture automatique activée", "success");
  }
}

// Capturer et traiter une frame
function captureAndProcessFrame() {
  const cameraElement = document.getElementById("attendanceCamera");
  const canvasElement = document.getElementById("attendanceCanvas");

  if (!cameraElement || !canvasElement || cameraElement.videoWidth === 0) {
    return;
  }

  const context = canvasElement.getContext("2d");
  canvasElement.width = cameraElement.videoWidth;
  canvasElement.height = cameraElement.videoHeight;
  context.drawImage(
    cameraElement,
    0,
    0,
    canvasElement.width,
    canvasElement.height
  );

  // Convertir en image base64
  const imageData = canvasElement.toDataURL("image/jpeg");

  // Envoyer au backend
  sendFrameToBackend(imageData);
}

// Envoyer la frame au backend pour traitement
async function sendFrameToBackend(imageData) {
  try {
    const response = await fetch("/attendance/frame/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": getCSRFToken(),
      },
      body: JSON.stringify({
        image: imageData,
      }),
    });

    const result = await response.json();
    if (result.recognized && result.recognized.length > 0) {
      result.recognized.forEach((r) => {
        console.log(`Reconnu: ${r.name} (${(r.confidence * 100).toFixed(1)}%)`);
      });
    }
    if (result.recognized) {
      drawBoxes(result.recognized);
    }

    const confirmed = stableRecognitions(result.recognized || []);
    confirmed.forEach(markPresentAuto);

    //console.log('Backend:', result);
  } catch (error) {
    console.error("Erreur envoi frame:", error);
  }
}

const seen = new Map(); // student_id -> timestamps[]

function stableRecognitions(recognized) {
  const now = Date.now();
  const STABLE_COUNT = 3;
  const WINDOW_MS = 10000;

  const confirmed = [];
  recognized.forEach((r) => {
    const arr = seen.get(r.student_id) || [];
    arr.push(now);
    const filtered = arr.filter((t) => now - t <= WINDOW_MS);
    seen.set(r.student_id, filtered);
    if (filtered.length >= STABLE_COUNT) confirmed.push(r);
  });
  return confirmed;
}

function markPresentAuto(r) {
    updateStudentStatus(r.student_id, "present", r.confidence);

    addDetectedStudent({
    student_id: r.student_id,
    name: r.name,
    student_number: r.student_number,
    confidence: r.confidence,
    });

  document.getElementById("saveAttendance").disabled = false;
}

function getCSRFToken() {
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrftoken="))
    ?.split("=")[1];
}
function drawBoxes(recognized) {
  const overlay = document.getElementById("cameraOverlay");
  overlay.innerHTML = "";
  recognized.forEach((r) => {
    const box = document.createElement("div");
    box.className = "face-box";
    box.style.top = r.box.top * 100 + "%";
    box.style.left = r.box.left * 100 + "%";
    box.style.width = (r.box.right - r.box.left) * 110 + "%";
    box.style.height = (r.box.bottom - r.box.top) * 110 + "%";

    const label = document.createElement("div");
    label.className = "face-label";
    label.textContent = `${r.name} (${Math.round(r.confidence * 100)}%)`;
    box.appendChild(label);

    overlay.appendChild(box);
  });
}

// Simuler la détection de visages
function simulateFaceDetection(canvas, overlay) {
  // Effacer l'overlay précédent
  if (overlay) {
    overlay.innerHTML = "";
  }

  // Simuler la détection de 1-3 visages aléatoires
  const numFaces = Math.floor(Math.random() * 3) + 1;
  const detected = [];

  for (let i = 0; i < numFaces; i++) {
    // Position aléatoire
    const x = Math.random() * (canvas.width - 100) + 50;
    const y = Math.random() * (canvas.height - 100) + 50;
    const width = 80 + Math.random() * 40;
    const height = width * 1.2;

    // Dessiner le cadre du visage
    if (overlay) {
      const faceBox = document.createElement("div");
      faceBox.className = "face-box";
      faceBox.style.left = `${(x / canvas.width) * 100}%`;
      faceBox.style.top = `${(y / canvas.height) * 100}%`;
      faceBox.style.width = `${(width / canvas.width) * 100}%`;
      faceBox.style.height = `${(height / canvas.height) * 100}%`;

      // Ajouter un label aléatoire
      const students = [
        "Marie Dubois",
        "Paul Leroy",
        "Anne Dupuis",
        "Thomas Martin",
      ];
      const randomStudent =
        students[Math.floor(Math.random() * students.length)];
      const confidence = (0.85 + Math.random() * 0.15).toFixed(2);

      const faceLabel = document.createElement("div");
      faceLabel.className = "face-label";
      faceLabel.textContent = `${randomStudent} (${(confidence * 100).toFixed(
        0
      )}%)`;
      faceBox.appendChild(faceLabel);

      overlay.appendChild(faceBox);
    }

    // Ajouter à la liste des détections
    detected.push({
      x,
      y,
      width,
      height,
      studentName: "Étudiant " + (i + 1),
      confidence: 0.85 + Math.random() * 0.15,
    });
  }

  // Mettre à jour le compteur
  updateDetectedCount(detected.length);

  // Simuler la reconnaissance (dans une application réelle, cela enverrait l'image à une API)
  simulateRecognition(detected);
}

// Simuler la reconnaissance
function simulateRecognition(detections) {
  // Simuler un délai de traitement
  setTimeout(() => {
    detections.forEach((detection) => {
      // Simuler l'identification d'un étudiant aléatoire
      const students = [
        { id: 1, name: "Marie Dubois", studentNumber: "ETU00123" },
        { id: 2, name: "Paul Leroy", studentNumber: "ETU00124" },
        { id: 3, name: "Anne Dupuis", studentNumber: "ETU00125" },
      ];

      const randomStudent =
        students[Math.floor(Math.random() * students.length)];
      const isNew = !recognizedStudents.some((s) => s.id === randomStudent.id);

      if (isNew) {
        // Ajouter à la liste des reconnus
        const recognizedStudent = {
          ...randomStudent,
          confidence: detection.confidence,
          timestamp: new Date().toISOString(),
          status: "present",
        };

        recognizedStudents.push(recognizedStudent);

        // Mettre à jour l'affichage
        addDetectedStudent(recognizedStudent);

        // Mettre à jour la table des étudiants inscrits
        updateStudentStatus(randomStudent.id, "present", detection.confidence);

        // Activer le bouton de sauvegarde
        document.getElementById("saveAttendance").disabled = false;
      }
    });

    // Mettre à jour le compteur
    updateRecognizedCount(recognizedStudents.length);
  }, 500);
}

// Ajouter un étudiant détecté à la liste
function addDetectedStudent(student) {
  const detectedList = document.getElementById("detectedList");
  const emptyDetections = document.getElementById("emptyDetections");

  if (emptyDetections) {
    emptyDetections.style.display = "none";
  }

  const avatar = generateAvatar(student.name);

  const detectedItem = document.createElement("div");
  detectedItem.className = "detected-item";
  detectedItem.dataset.studentId = student.student_id;

  detectedItem.innerHTML = `
        <div class="student-avatar" style="background-color: ${avatar.color}">
            ${avatar.initials}
        </div>
        <div class="student-info">
            <div class="student-name">${student.name}</div>
            <div class="student-id">${student.student_number}</div>

        </div>
        <div class="confidence-badge">
            ${(student.confidence * 100).toFixed(1)}%
        </div>
    `;

  if (detectedList) {
    // Ajouter au début de la liste
    detectedList.insertBefore(detectedItem, detectedList.firstChild);

    // Limiter à 10 éléments affichés
    if (detectedList.children.length > 10) {
      detectedList.removeChild(detectedList.lastChild);
    }
  }
}

// Mettre à jour le statut d'un étudiant
function updateStudentStatus(studentId, status, confidence = null) {
  const rows = document.querySelectorAll(
    `#enrolledStudents tbody tr[data-student-id="${studentId}"]`
  );

  rows.forEach((row) => {
    // Mettre à jour le statut
    const statusCell = row.querySelector(".status-badge");
    if (statusCell) {
      statusCell.className = `status-badge status-${status}`;
      statusCell.textContent = getStatusText(status);
    }

    // Mettre à jour l'heure
    const timeCell = row.cells[3];
    if (timeCell && status !== "pending") {
      timeCell.textContent = formatTime(new Date());
    }

    // Mettre à jour le score
    const scoreCell = row.cells[4];
    if (scoreCell && confidence !== null) {
      scoreCell.innerHTML = `<span class="confidence-badge">${(
        confidence * 100
      ).toFixed(1)}%</span>`;
    }
  });
}

// Mettre à jour le compteur des détections
function updateDetectedCount(count) {
  const countElement = document.getElementById("detectedCount");
  if (countElement) {
    countElement.textContent = count;
  }
}

// Mettre à jour le compteur des reconnus
function updateRecognizedCount(count) {
  const countElement = document.getElementById("recognizedCount");
  if (countElement) {
    countElement.textContent = count;
  }
}

// Mettre à jour le statut de la caméra
function updateCameraStatus(status, text) {
  const statusElement = document.getElementById("cameraStatus");
  const statusText = document.getElementById("cameraStatusText");

  if (statusElement && statusText) {
    if (status === "active") {
      statusElement.className = "spinner-border spinner-border-sm text-success";
    } else if (status === "inactive") {
      statusElement.className = "spinner-border spinner-border-sm text-danger";
    } else {
      statusElement.className = "spinner-border spinner-border-sm text-primary";
    }

    statusText.textContent = text;
  }
}

// Marquer comme présent manuellement
function markAsPresent(studentId) {
  updateStudentStatus(studentId, "present", 1.0);
  showNotification("Étudiant marqué comme présent", "success");
}

// Marquer comme en retard manuellement
function markAsLate(studentId) {
  updateStudentStatus(studentId, "late", 1.0);
  showNotification("Étudiant marqué comme en retard", "warning");
}

// Marquer comme absent manuellement
function markAsAbsent(studentId) {
  updateStudentStatus(studentId, "absent");
  showNotification("Étudiant marqué comme absent", "error");
}

function saveAttendance() {
  const courseId = document.getElementById("selectCourse").value;
  const sessionDate = document.getElementById("sessionDate").value;

  if (!courseId || !sessionDate) {
    alert("Veuillez sélectionner un cours et une date.");
    return;
  }

  const attendanceMap = new Map();

  const detectedItems = document.querySelectorAll(
    "#detectedList .detected-item"
  );

  detectedItems.forEach((item) => {
    const studentId = item.dataset.studentId;
    if (!studentId) return;

    const confidenceText = item.querySelector(".confidence-badge")?.textContent;
    const confidence = confidenceText
      ? parseFloat(confidenceText.replace("%", "")) / 100
      : 0.0;

    // 🧠 Si déjà présent, garder la meilleure confidence
    if (
      !attendanceMap.has(studentId) ||
      attendanceMap.get(studentId).confidence < confidence
    ) {
      attendanceMap.set(studentId, {
        student_id: studentId,
        status: "present",
        confidence: confidence,
      });
    }
  });

  const attendance = Array.from(attendanceMap.values());

  console.log("Attendance dédupliquée:", attendance);

  fetch("/attendance/save/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": getCSRFToken(),
    },
    body: JSON.stringify({
      course_id: courseId,
      session_date: sessionDate,
      attendance: attendance,
    }),
  })
    .then((response) => {
      if (!response.ok) throw new Error("Erreur serveur");
      return response.json();
    })
    .then((data) => {
      alert(`Présence sauvegardée (${data.saved} étudiants uniques)`);
    })
    .catch((error) => {
      console.error("Erreur sauvegarde:", error);
      alert("Erreur lors de la sauvegarde");
    });
}


// Réinitialiser l'interface de présence
function resetAttendanceInterface() {
  // Arrêter la caméra et la capture automatique
  if (isAutoCaptureEnabled) {
    toggleAutoCapture();
  }

  stopCamera();

  // Réinitialiser les listes
  recognizedStudents = [];
  detectedStudents = [];

  // Réinitialiser les compteurs
  updateDetectedCount(0);
  updateRecognizedCount(0);

  // Réinitialiser la liste des détections
  const detectedList = document.getElementById("detectedList");
  const emptyDetections = document.getElementById("emptyDetections");

  if (detectedList) {
    detectedList.innerHTML = "";
  }

  if (emptyDetections) {
    emptyDetections.style.display = "block";
  }

  // Désactiver les boutons
  document.getElementById("toggleCamera").disabled = true;
  document.getElementById("toggleAutoCapture").disabled = true;
  document.getElementById("saveAttendance").disabled = true;

  // Mettre à jour le statut
  updateCameraStatus("inactive", "Prêt pour une nouvelle session");
}

// Nettoyer à la fermeture de la page
window.addEventListener("beforeunload", function () {
  if (cameraStream) {
    stopCamera();
  }

  if (autoCaptureInterval) {
    clearInterval(autoCaptureInterval);
  }
});
