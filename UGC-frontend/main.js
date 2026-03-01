document.addEventListener('DOMContentLoaded', () => {
  const generateBtn = document.getElementById('generate-btn');
  const btnText = generateBtn.querySelector('.btn-text');
  const formContainer = document.getElementById('form-container');
  const successContainer = document.getElementById('success-container');
  const resetBtn = document.getElementById('reset-btn');

  const adPrompt = document.getElementById('ad-prompt');

  const previewShimmer = document.getElementById('preview-shimmer');
  const generatedPreview = document.getElementById('generated-preview');
  const previewStatus = document.getElementById('preview-status');
  const successMsg = document.getElementById('success-message');

  // Ad Type Toggle (Simplified since Video is disabled)
  const toggleOptions = document.querySelectorAll('.toggle-option');
  let selectedType = 'image';

  toggleOptions.forEach(option => {
    option.addEventListener('click', () => {
      if (option.classList.contains('disabled')) return;
      toggleOptions.forEach(opt => opt.classList.remove('active'));
      option.classList.add('active');
      selectedType = option.dataset.value;
    });
  });

  // Poll ComfyUI history until the image is ready
  async function pollForImage(promptId) {
    const COMFY_URL = 'http://localhost:8188';
    const maxAttempts = 120; // 10 minutes max (every 5s)
    let attempt = 0;

    previewStatus.innerText = 'Génération en cours... (cela peut prendre 5 à 20 minutes sur CPU)';

    while (attempt < maxAttempts) {
      attempt++;
      await new Promise(resolve => setTimeout(resolve, 5000)); // wait 5s between checks

      try {
        const histRes = await fetch(`${COMFY_URL}/history/${promptId}`);
        if (!histRes.ok) continue;

        const history = await histRes.json();
        const entry = history[promptId];

        if (!entry || !entry.outputs) continue;

        // Find the first image output
        for (const nodeId in entry.outputs) {
          const nodeOut = entry.outputs[nodeId];
          if (nodeOut.images && nodeOut.images.length > 0) {
            const img = nodeOut.images[0];
            const imageUrl = `${COMFY_URL}/view?filename=${img.filename}&subfolder=${img.subfolder}&type=${img.type}`;

            // Display the image
            previewShimmer.style.display = 'none';
            previewStatus.style.display = 'none';
            generatedPreview.src = imageUrl;
            generatedPreview.style.display = 'block';
            successMsg.innerText = 'Votre visuel UGC généré par IA est prêt !';
            return; // Done!
          }
        }
      } catch (e) {
        console.warn('Polling error (retrying...):', e.message);
      }
    }

    // Timeout after max attempts
    previewShimmer.style.display = 'none';
    previewStatus.innerText = 'La génération prend plus de temps que prévu. Vérifiez ComfyUI sur http://localhost:8188';
  }

  // Form Submission
  generateBtn.addEventListener('click', async (e) => {
    e.preventDefault();

    if (!adPrompt.value.trim()) {
      alert('Please describe your product for the AI.');
      return;
    }

    generateBtn.disabled = true;
    generateBtn.classList.add('loading');
    const originalBtnText = btnText.innerText;
    btnText.innerText = 'Initialisation de l\'IA...';

    const payload = {
      type: selectedType,
      prompt: adPrompt.value.trim()
    };

    try {
      const response = await fetch('https://edie-unlooted-ramon.ngrok-free.dev/webhook-test/ugc-generator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        // Show the success/preview container immediately
        formContainer.classList.add('hidden');
        successContainer.classList.remove('hidden');

        try {
          const result = await response.json();
          const promptId = result.prompt_id;

          if (promptId) {
            // Start polling ComfyUI for the image
            pollForImage(promptId);
          } else if (result.preview_url || result.url) {
            // Fallback: direct URL provided
            const url = result.preview_url || result.url;
            setTimeout(() => {
              generatedPreview.src = url;
              generatedPreview.onload = () => {
                previewShimmer.style.display = 'none';
                previewStatus.style.display = 'none';
                generatedPreview.style.display = 'block';
              };
            }, 1500);
          } else {
            previewStatus.innerText = 'Génération lancée. Consultez les sorties dans le dossier outputs/.';
          }
        } catch (e) {
          console.log('Response not JSON:', e);
          previewStatus.innerText = 'Génération lancée.';
        }
      } else {
        throw new Error('Failed to generate visual');
      }
    } catch (error) {
      console.error('Generation Error:', error);
      let errorMsg = 'Échec de la connexion à l\'IA.';
      if (error instanceof TypeError && error.message.includes('fetch')) {
        errorMsg += '\n\nVérifiez que:\n- Le tunnel ngrok est actif\n- n8n fonctionne sur localhost:5678';
      }
      alert(errorMsg);
    } finally {
      generateBtn.disabled = false;
      generateBtn.classList.remove('loading');
      btnText.innerText = originalBtnText;
    }
  });

  // Reset
  resetBtn.addEventListener('click', () => {
    adPrompt.value = '';
    previewShimmer.style.display = 'block';
    previewStatus.style.display = 'block';
    previewStatus.innerText = 'Your AI UGC visual is being generated...';
    generatedPreview.style.display = 'none';
    generatedPreview.src = '';
    successContainer.classList.add('hidden');
    formContainer.classList.remove('hidden');
  });
});
