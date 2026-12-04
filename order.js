(() => {
  const form = document.querySelector("#order-form");
  if (!form) return;
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const modeInputs = $('input[name="orderMode"]', form);
  const offerInputs = $('input[name="offer"]', form);
  const offerPrice = $("#offer-price");
  const offers = {back:{label:"Cover du dos du PC",price:10,zones:["Cover du dos du PC"]},keyboard:{label:"Autour du clavier",price:15,zones:["Autour du clavier"]},pack:{label:"Pack complet",price:20,zones:["Cover du dos du PC","Autour du clavier"]}};
  function selectedOffer(){return offers[$('input[name="offer"]:checked',form)?.value||"back"];}
  function updateOfferPrice(){if(offerPrice)offerPrice.textContent=selectedOffer().price+" USD";}
  offerInputs.forEach(input=>input.addEventListener("change",updateOfferPrice));updateOfferPrice();

  const designInput = $("#design-files");
  const deviceInput = $("#device-files");
  const submitButton = $("#submit-order");
  const feedback = $("#order-feedback");
  const fileState = { design: [], device: [] };
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxBytes = 4 * 1024 * 1024;

  function currentMode() { return $('input[name="orderMode"]:checked', form)?.value || "collection"; }
  function setFeedback(message, error=false) {
    feedback.textContent = message;
    feedback.className = "form-feedback is-visible" + (error ? " is-error" : "");
  }
  function renderFiles(kind) {
    const host = $(kind === "design" ? "#design-previews" : "#device-previews");
    host.replaceChildren();
    fileState[kind].forEach((file, index) => {
      const card = document.createElement("div");
      card.className = "file-preview";
      const image = document.createElement("img");
      image.src = file.preview;
      image.alt = file.file.name;
      const name = document.createElement("span");
      name.textContent = file.file.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Retirer " + file.file.name);
      remove.addEventListener("click", () => {
        URL.revokeObjectURL(file.preview);
        fileState[kind].splice(index, 1);
        syncInput(kind);
        renderFiles(kind);
      });
      card.append(image, name, remove);
      host.append(card);
    });
  }
  function syncInput(kind) {
    const input = kind === "design" ? designInput : deviceInput;
    const transfer = new DataTransfer();
    fileState[kind].forEach(item => transfer.items.add(item.file));
    input.files = transfer.files;
  }
  function handleFiles(kind, input) {
    const incoming = [...input.files];
    const limit = kind === "design" ? 3 : 5;
    let rejected = "";
    for (const file of incoming) {
      if (!allowedTypes.includes(file.type)) { rejected = "Format non accepté : utilise JPG, PNG ou WEBP."; continue; }
      if (file.size > maxBytes) { rejected = "Une image dépasse 4 Mo. Réduis sa taille avant de la joindre."; continue; }
      if (fileState[kind].length >= limit) { rejected = "Maximum " + limit + " image(s) pour cette catégorie."; break; }
      if (fileState[kind].some(item => item.file.name === file.name && item.file.size === file.size)) continue;
      fileState[kind].push({ file, preview: URL.createObjectURL(file) });
    }
    syncInput(kind);
    renderFiles(kind);
    if (rejected) setFeedback(rejected, true);
    else feedback.className = "form-feedback";
  }
  function updateMode() {
    const custom = currentMode() === "custom";
    $("#collection-panel").hidden = custom;
    $("#custom-panel").hidden = !custom;
    designInput.required = custom;
    feedback.className = "form-feedback";
  }
  modeInputs.forEach(input => input.addEventListener("change", updateMode));
  designInput.addEventListener("change", () => handleFiles("design", designInput));
  deviceInput.addEventListener("change", () => handleFiles("device", deviceInput));
  updateMode();
  // Prefill from the homepage configurator without skipping any required checks.
  const query = new URLSearchParams(window.location.search);
  const requestedOffer = query.get("offer");
  if (requestedOffer && offers[requestedOffer]) {
    const offerInput = $('input[name="offer"][value="' + requestedOffer + '"]', form);
    if (offerInput) offerInput.checked = true;
    updateOfferPrice();
  }
  const requestedDesign = query.get("design");
  if (requestedDesign === "custom") {
    const customMode = $('input[name="orderMode"][value="custom"]', form);
    if (customMode) { customMode.checked = true; updateMode(); }
  } else if (requestedDesign) {
    const designMap = {"01":"NO RULES — Graffiti / Purple","02":"FORM SHIFT — Abstract / Coral","03":"CORE MARK — Minimal / Mono","04":"STAY WEIRD — Graffiti / Silver","05":"OUT OF LINE — Abstract / Violet","06":"AFTER DARK — Minimal / Black"};
    const select = $("#design-choice");
    if (select && designMap[requestedDesign]) select.value = designMap[requestedDesign];
  }
  const brandField = $('input[name="brand"]', form), modelField = $('input[name="model"]', form);
  if (brandField && query.get("brand")) brandField.value = query.get("brand").slice(0,100);
  if (modelField && query.get("model")) modelField.value = query.get("model").slice(0,160);

  async function uploadFile(file, category, orderId) {
    const data = new FormData();
    data.append("file", file);
    data.append("orderId", orderId);
    data.append("category", category);
    const response = await fetch("/api/upload", { method: "POST", body: data });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Une image n'a pas pu être envoyée.");
    return result;
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const mode = currentMode();
    if (!fileState.device.length) return setFeedback("Ajoute au moins une photo de ton ordinateur pour que nous puissions vérifier le modèle.", true);
    if (mode === "custom" && !fileState.design.length) return setFeedback("Ajoute au moins une image de ton design personnalisé.", true);
    const allFiles = [...fileState.design.map(item => ({ file: item.file, category: "design" })), ...fileState.device.map(item => ({ file: item.file, category: "device" }))];
    if (allFiles.length > 8) return setFeedback("Tu peux joindre 8 images au maximum.", true);

    submitButton.disabled = true;
    submitButton.textContent = "Envoi en cours…";
    try {
      const orderId = crypto.randomUUID();
      const uploaded = [];
      for (let index = 0; index < allFiles.length; index++) {
        const item = allFiles[index];
        setFeedback("Envoi des images " + (index + 1) + " / " + allFiles.length + "…");
        const result = await uploadFile(item.file, item.category, orderId);
        uploaded.push(result);
      }
      const values = new FormData(form);
      const payload = {
        id: orderId,
        website: values.get("website"),
        mode,
        design: mode === "collection" ? values.get("design") : "Création à partir d'une image fournie",
        laptop: {
          brand: values.get("brand"),
          model: values.get("model"),
          screen: values.get("screen"),
          generation: values.get("generation"),
          widthCm: values.get("width"),
          depthCm: values.get("depth")
        },
        offer: selectedOffer().label,
        offerCode: values.get("offer"),
        unitPriceUSD: selectedOffer().price,
        zones: selectedOffer().zones,
        finish: values.get("finish"),
        quantity: values.get("quantity"),
        customer: {
          name: values.get("customerName"),
          contact: values.get("customerContact"),
          email: values.get("customerEmail"),
          city: values.get("customerCity")
        },
        notes: values.get("notes"),
        files: uploaded
      };
      setFeedback("Enregistrement sécurisé de ta demande…");
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "La demande n'a pas pu être enregistrée.");
      setFeedback("Demande enregistrée avec succès. Référence : " + result.id + ". Tes photos et ton visuel sont conservés dans un espace privé. SKINZ LAB pourra maintenant examiner ton modèle et te recontacter pour confirmer les dimensions, le prix et la faisabilité.");
      form.reset();
      Object.values(fileState).forEach(items => items.forEach(item => URL.revokeObjectURL(item.preview)));
      fileState.design = [];
      fileState.device = [];
      renderFiles("design");
      renderFiles("device");
      updateMode();
    } catch (error) {
      setFeedback(error.message || "Une erreur est survenue. Vérifie ta connexion et réessaie.", true);
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Envoyer ma demande <span>↗</span>';
    }
  });
})();
