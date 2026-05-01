/* ===================================================================
   GRAFIK OLUŞTURUCU — ANA SCRIPT
   Sütun ekleme, silme, sürükleme (mouse + touch) ve yüzde güncelleme.
   =================================================================== */

(function () {
  'use strict';

  // ——— DOM referansları ———
  const addBtn = document.getElementById('addColumnBtn');
  const columnsWrap = document.getElementById('columnsWrapper');
  const emptyState = document.getElementById('emptyState');

  // Her sütun için artan ID
  let columnIdCounter = 0;

  // ——— Yardımcı: boş durum görünürlüğü ———
  function refreshEmptyState() {
    const hasColumns = columnsWrap.children.length > 0;
    emptyState.classList.toggle('hidden', hasColumns);
  }

  // ——————————————————————————————————————————————
  //  SÜTUN EKLEME
  // ——————————————————————————————————————————————

  /**
   * Yeni bir sütun kartı oluşturur ve DOM'a ekler.
   * @param {number} [initialPercent=50] – başlangıç doluluk yüzdesi
   */
  function addColumn(initialPercent = 50) {
    columnIdCounter++;
    const id = columnIdCounter;

    // — Kart konteyneri —
    const card = document.createElement('div');
    card.className = 'column-card';
    card.dataset.id = id;

    // — Silme butonu —
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', 'Sütunu sil');
    deleteBtn.title = 'Sütunu sil';
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', () => removeColumn(card));

    // — Etiket input alanı —
    const labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.className = 'label-input';
    labelInput.placeholder = 'Etiket';
    labelInput.setAttribute('aria-label', `Sütun ${id} etiketi`);
    labelInput.maxLength = 24;

    // — Çubuk track (dış çerçeve) —
    const barTrack = document.createElement('div');
    barTrack.className = 'bar-track';
    barTrack.setAttribute('role', 'slider');
    barTrack.setAttribute('aria-label', `Sütun ${id} doluluk oranı`);
    barTrack.setAttribute('aria-valuemin', '0');
    barTrack.setAttribute('aria-valuemax', '100');
    barTrack.setAttribute('aria-valuenow', String(initialPercent));
    barTrack.tabIndex = 0;

    // — Doluluk çubuğu —
    const barFill = document.createElement('div');
    barFill.className = 'bar-fill';
    barFill.style.height = initialPercent + '%';

    // — Tutamak (handle) —
    const handle = document.createElement('div');
    handle.className = 'bar-handle';

    // — Yüzde etiketi —
    const percentLabel = document.createElement('span');
    percentLabel.className = 'percent-label';
    percentLabel.textContent = `%${initialPercent}`;

    // — Sütun içi dikey etiket —
    const barLabel = document.createElement('span');
    barLabel.className = 'bar-label';
    barLabel.textContent = '';

    // Etiket input değiştiğinde sütun içindeki dikey etiketi güncelle
    labelInput.addEventListener('input', () => {
      barLabel.textContent = labelInput.value;
    });

    // Handle & percentLabel & barLabel, fill'in içine — böylece fill hareket ettiğinde birlikte kayar
    barFill.appendChild(handle);
    barFill.appendChild(percentLabel);
    barFill.appendChild(barLabel);
    barTrack.appendChild(barFill);

    // Kartı birleştir
    card.appendChild(deleteBtn);
    card.appendChild(labelInput);
    card.appendChild(barTrack);

    columnsWrap.appendChild(card);

    // Yüzde konumunu güncelle
    updatePercentPosition(barFill, percentLabel, initialPercent);

    // Sürükleme olaylarını bağla
    attachDragEvents(barTrack, barFill, percentLabel, handle);

    // Klavye erişilebilirliği
    attachKeyboardEvents(barTrack, barFill, percentLabel);

    // Boş durumu güncelle
    refreshEmptyState();

    // Yeni sütuna kaydır
    requestAnimationFrame(() => {
      card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  }

  // ——————————————————————————————————————————————
  //  SÜTUN SİLME
  // ——————————————————————————————————————————————

  /**
   * Kartı animasyonlu bir şekilde kaldırır.
   * @param {HTMLElement} card
   */
  function removeColumn(card) {
    card.style.animation = 'cardRemove 0.25s ease forwards';
    card.addEventListener('animationend', () => {
      card.remove();
      refreshEmptyState();
    }, { once: true });
  }

  // ——————————————————————————————————————————————
  //  YÜZDE KONUMU GÜNCELLEME
  // ——————————————————————————————————————————————

  /**
   * Yüzde etiketinin konumunu ve rengini günceller.
   * Doluluk çok düşükse etiketi çubuğun üstüne taşır.
   */
  function updatePercentPosition(barFill, percentLabel, percent) {
    const barHeight = barFill.parentElement.clientHeight;
    const fillHeight = (percent / 100) * barHeight;

    if (fillHeight < 36) {
      // Doluluk çok az — etiketi barFill'in üstüne taşı
      percentLabel.classList.add('above');
      percentLabel.style.bottom = 'auto';
      percentLabel.style.top = '-22px';
    } else {
      percentLabel.classList.remove('above');
      percentLabel.style.top = 'auto';
      percentLabel.style.bottom = '8px';
    }
  }

  // ——————————————————————————————————————————————
  //  SÜRÜKLEME MEKANİZMASI (Mouse + Touch)
  // ——————————————————————————————————————————————

  /**
   * Bir bar-track öğesine mouse ve touch sürükleme olaylarını bağlar.
   */
  function attachDragEvents(barTrack, barFill, percentLabel, handle) {
    let isDragging = false;

    // — Ortak: yüzdeyi hesapla ve uygula —
    function setPercentFromPointer(clientY) {
      const rect = barTrack.getBoundingClientRect();
      // Track'in üstünden gelen Y mesafesi
      const offsetY = clientY - rect.top;
      // Altta doluluk olduğundan yüzdeyi ters hesapla
      let percent = ((rect.height - offsetY) / rect.height) * 100;
      // Sınırla
      percent = Math.max(0, Math.min(100, percent));
      percent = Math.round(percent);

      // Uygula
      barFill.style.height = percent + '%';
      percentLabel.textContent = `%${percent}`;
      barTrack.setAttribute('aria-valuenow', String(percent));
      updatePercentPosition(barFill, percentLabel, percent);
    }

    // — Mouse olayları —
    function onMouseDown(e) {
      // input üzerinde sürükleme başlamasın
      if (e.target.tagName === 'INPUT') return;
      e.preventDefault();
      isDragging = true;
      barTrack.classList.add('dragging');
      setPercentFromPointer(e.clientY);
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }

    function onMouseMove(e) {
      if (!isDragging) return;
      e.preventDefault();
      setPercentFromPointer(e.clientY);
    }

    function onMouseUp() {
      isDragging = false;
      barTrack.classList.remove('dragging');
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    }

    // — Touch olayları —
    function onTouchStart(e) {
      if (e.target.tagName === 'INPUT') return;
      isDragging = true;
      barTrack.classList.add('dragging');
      const touch = e.touches[0];
      setPercentFromPointer(touch.clientY);
    }

    function onTouchMove(e) {
      if (!isDragging) return;
      e.preventDefault(); // sayfayı kaydırmayı engelle
      const touch = e.touches[0];
      setPercentFromPointer(touch.clientY);
    }

    function onTouchEnd() {
      isDragging = false;
      barTrack.classList.remove('dragging');
    }

    barTrack.addEventListener('mousedown', onMouseDown);
    barTrack.addEventListener('touchstart', onTouchStart, { passive: true });
    barTrack.addEventListener('touchmove', onTouchMove, { passive: false });
    barTrack.addEventListener('touchend', onTouchEnd);
  }

  // ——————————————————————————————————————————————
  //  KLAVYE ERİŞİLEBİLİRLİK
  // ——————————————————————————————————————————————

  /**
   * Ok tuşlarıyla yüzde değiştirme.
   */
  function attachKeyboardEvents(barTrack, barFill, percentLabel) {
    barTrack.addEventListener('keydown', (e) => {
      let current = parseInt(barTrack.getAttribute('aria-valuenow'), 10);
      let step = e.shiftKey ? 10 : 1;

      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        current = Math.min(100, current + step);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        current = Math.max(0, current - step);
      } else {
        return;
      }

      barFill.style.height = current + '%';
      percentLabel.textContent = `%${current}`;
      barTrack.setAttribute('aria-valuenow', String(current));
      updatePercentPosition(barFill, percentLabel, current);
    });
  }

  // ——————————————————————————————————————————————
  //  OLAY DİNLEYİCİLERİ
  // ——————————————————————————————————————————————

  // "+" butonu
  addBtn.addEventListener('click', () => addColumn());

  // Başlangıçta boş durumu göster
  refreshEmptyState();
})();
