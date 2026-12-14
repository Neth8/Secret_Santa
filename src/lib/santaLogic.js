import confetti from 'canvas-confetti';

export function fireFestiveConfetti(intense = false) {
  const colors = ['#FFD166', '#EF476F', '#06D6A0', '#4CC9F0', '#FFF8E7'];
  if (!intense) {
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.65 },
      colors,
    });
    return;
  }

  const end = Date.now() + 2600;
  (function frame() {
    confetti({
      particleCount: 7,
      angle: 60,
      spread: 65,
      origin: { x: 0, y: 0.7 },
      colors,
    });
    confetti({
      particleCount: 7,
      angle: 120,
      spread: 65,
      origin: { x: 1, y: 0.7 },
      colors,
    });
    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  })();
}

// Generates a guaranteed derangement (nobody gets themselves, everyone gets 1 gift)
export function generateDerangement(participants) {
  const active = participants.filter((p) => p.is_active);
  if (active.length < 2) {
    throw new Error('At least 2 active participants are required for the draw.');
  }

  const shuffled = [...active];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.map((picker, idx) => {
    const recipient = shuffled[(idx + 1) % shuffled.length];
    return {
      picker_id: picker.id,
      recipient_id: recipient.id,
    };
  });
}

// Generates unpredictable GFT-XXX codes unique within the event
export function generateUniqueGiftCode(existingCodesSet) {
  let code = '';
  let attempts = 0;
  do {
    const num = Math.floor(100 + Math.random() * 900);
    code = `GFT-${num}`;
    attempts++;
    if (attempts > 850) {
      const ext = Math.floor(1000 + Math.random() * 9000);
      code = `GFT-${ext}`;
      break;
    }
  } while (existingCodesSet.has(code));
  existingCodesSet.add(code);
  return code;
}

// Catalogue matcher within budget bounds
export function recommendFromCatalog({ suggestion, catalog, minBudget, maxBudget }) {
  const validItems = catalog.filter(
    (item) =>
      item.in_stock &&
      Number(item.price) >= Number(minBudget) &&
      Number(item.price) <= Number(maxBudget)
  );

  if (!validItems.length) return [];

  const text = `${suggestion?.category || ''} ${suggestion?.suggestion_text || ''}`.toLowerCase();

  const scored = validItems.map((item) => {
    let score = 0;
    if (
      suggestion?.category &&
      item.category.toLowerCase() === suggestion.category.toLowerCase()
    ) {
      score += 5;
    }
    const words = text.split(/\s+/).filter((w) => w.length > 2);
    for (const w of words) {
      if (item.item_name.toLowerCase().includes(w)) score += 3;
    }
    return { ...item, score };
  });

  scored.sort((a, b) => b.score - a.score || Number(a.price) - Number(b.price));
  return scored.slice(0, 3);
}
