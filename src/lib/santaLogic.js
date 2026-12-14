// Generates a guaranteed derangement (nobody gets themselves, everyone gets 1 gift)
export function generateDerangement(participants) {
  const active = participants.filter((p) => p.is_active);
  if (active.length < 2) {
    throw new Error('At least 2 active participants are required for the draw.');
  }

  // Fisher-Yates shuffle
  const shuffled = [...active];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Cycle mapping: shuffled[i] -> shuffled[(i + 1) % n]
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
    const num = Math.floor(100 + Math.random() * 900); // 100..999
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

// Catalogue matcher within budget bounds (respects approved catalog only)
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
