// =================================================================
// 💬 FUNÇÃO DE MENSAGEM DE AVISO
// =================================================================
function showMessage(text, type = "info") {
  const messageDiv = document.getElementById("message");
  messageDiv.textContent = text;
  messageDiv.className = `message ${type}`;
  messageDiv.style.display = "block";
  setTimeout(() => {
    messageDiv.style.display = "none";
  }, 5000);
}

// =================================================================
// 📚 FUNÇÃO PRINCIPAL DE BUSCA (COORDENA AS DUAS APIs)
// =================================================================
async function searchBooks() {
  let query = document.getElementById("searchInput").value.trim();
  const resultsDiv = document.getElementById("results");
  resultsDiv.innerHTML = "Carregando...";

  // Verifica se o texto é muito longo
  if (query.length > 500) {
    showMessage(
      "⚠️ O texto digitado é muito longo. A pesquisa foi encurtada para caber no limite da API.",
      "warning"
    );
    query = query.substring(0, 500);
  }

  // Se a busca for vazia, interrompe
  if (!query) {
    resultsDiv.innerHTML = "Por favor, digite um termo de busca.";
    return;
  }

  const authorQuery = query;

  // Chamadas paralelas para as duas APIs
  const [googleResults, openLibraryResults] = await Promise.all([
    searchGoogleBooks(authorQuery),
    searchOpenLibrary(authorQuery),
  ]).catch((error) => {
    console.error("Erro ao buscar em uma ou ambas as APIs:", error);
    resultsDiv.innerHTML = "Erro ao buscar livros nas fontes de dados.";
    return [[], []];
  });

  // Combina e renderiza os resultados
  const allResults = [...googleResults, ...openLibraryResults];
  renderResults(allResults, resultsDiv);
}

// =================================================================
// 🔍 FUNÇÃO 1: GOOGLE BOOKS API (Ordena pelo Mais Novo)
// =================================================================
async function searchGoogleBooks(query) {
  const apiQuery = `inauthor:${query}`;
  const URL = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
    apiQuery
  )}&orderBy=newest`;

  const response = await fetch(URL);
  const data = await response.json();

  if (data.items) {
    return data.items.map((item) => ({
      title: item.volumeInfo.title || "Título desconhecido",
      authors: item.volumeInfo.authors
        ? item.volumeInfo.authors.join(", ")
        : "Autor desconhecido",
      publishedYear: item.volumeInfo.publishedDate
        ? item.volumeInfo.publishedDate.substring(0, 4)
        : "Ano não informado",
      thumbnail:
        item.volumeInfo.imageLinks?.thumbnail ||
        "https://via.placeholder.com/128x180?text=Sem+Capa",
      description: item.volumeInfo.description || "Sem descrição disponível.",
    }));
  }
  return [];
}

// =================================================================
// 📚 FUNÇÃO 2: OPEN LIBRARY API
// =================================================================
async function searchOpenLibrary(query) {
  const response = await fetch(
    `https://openlibrary.org/search.json?author=${encodeURIComponent(query)}`
  );
  const data = await response.json();

  if (data.docs) {
    return data.docs.map((doc) => ({
      title: doc.title || "Título desconhecido (OL)",
      authors: doc.author_name
        ? doc.author_name.join(", ")
        : "Autor desconhecido",
      publishedYear: doc.first_publish_year
        ? doc.first_publish_year.toString()
        : "Ano não informado",
      thumbnail: doc.cover_i
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
        : "https://via.placeholder.com/128x180?text=Sem+Capa+(OL)",
      description: "Sem descrição disponível. (Fonte: Open Library)",
      source: "OpenLibrary",
    }));
  }
  return [];
}

// =================================================================
// 🖼️ FUNÇÃO PARA RENDERIZAR OS RESULTADOS DE AMBAS AS FONTES
// =================================================================
function renderResults(books, resultsDiv) {
  resultsDiv.innerHTML = "";
  if (books.length > 0) {
    const uniqueTitles = new Set();
    const uniqueBooks = books.filter((book) => {
      if (uniqueTitles.has(book.title)) {
        return false;
      }
      uniqueTitles.add(book.title);
      return true;
    });

    uniqueBooks.forEach((book) => {
      const bookDiv = document.createElement("div");
      bookDiv.className = "book";

      bookDiv.innerHTML = `
        <img src="${book.thumbnail}" alt="Capa do livro" />
        <div class="book-info">
          <h3>${book.title}</h3>
          <p class="author">${book.authors}</p>
          <p class="year">${book.publishedYear}</p>
        </div>
      `;

      bookDiv.onclick = () => showModal(book.title, book.description);
      resultsDiv.appendChild(bookDiv);
    });
  } else {
    resultsDiv.innerHTML = "Nenhum resultado encontrado em ambas as fontes.";
  }
}

// =================================================================
// 🟢 FUNÇÕES DO MODAL DE DESCRIÇÃO
// =================================================================
function showModal(title, description) {
  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modalTitle");
  const modalDescription = document.getElementById("modalDescription");

  modalTitle.textContent = title;
  modalDescription.textContent = description;
  modal.style.display = "block";
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
}

// =================================================================
// 📸 FUNÇÕES DE CÂMERA E COMENTÁRIO
// =================================================================
let stream;

async function openPhotoModal() {
  const modal = document.getElementById("photoModal");
  const video = document.getElementById("videoElement");
  const preview = document.getElementById("photoPreview");
  const canvas = document.getElementById("canvasElement");

  preview.style.display = "none";
  canvas.style.display = "none";
  video.style.display = "block";

  modal.style.display = "block";
  document.getElementById("commentInput").value = "";

  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
    document.getElementById("takePhotoButton").textContent = "Tirar Foto";
  } catch (err) {
    showMessage(
      "❌ Erro: Não foi possível acessar a câmera. Verifique as permissões.",
      "warning"
    );
    console.error("Erro ao acessar câmera:", err);
    video.style.display = "none";
  }
}

function takePhoto() {
  const video = document.getElementById("videoElement");
  const canvas = document.getElementById("canvasElement");
  const preview = document.getElementById("photoPreview");
  const button = document.getElementById("takePhotoButton");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const context = canvas.getContext("2d");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  const photoData = canvas.toDataURL("image/png");
  preview.src = photoData;

  video.style.display = "none";
  preview.style.display = "block";

  button.textContent = "Tirar Outra Foto";
}

function closePhotoModal() {
  const modal = document.getElementById("photoModal");
  modal.style.display = "none";

  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
}

function submitComment() {
  const comment = document.getElementById("commentInput").value.trim();
  const preview = document.getElementById("photoPreview");

  if (!comment && preview.style.display !== "block") {
    showMessage("Por favor, tire uma foto e deixe um comentário.", "info");
    return;
  }

  showMessage(
    "✅ Compartilhamento enviado com sucesso! Obrigado por sua contribuição.",
    "info"
  );
  closePhotoModal();
}

// =================================================================
// ⚙️ REGISTRO DO SERVICE WORKER (PWA)
// =================================================================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./pwabuilder-sw.js") // CORRIGIDO: Referencia o arquivo correto
      .then(() => console.log("✅ Service Worker registrado com sucesso."))
      .catch((err) =>
        console.error("❌ Erro ao registrar o Service Worker:", err)
      );
  });
}