// ==UserScript==
// @name         Movable Dual Calculators Resizable (Bigger Default Size)
// @namespace    http://tampermonkey.net/
// @version      3.6
// @description  Floating dual calculator with space handling, responsive resizing and drag.
// @match        https://beta.console.harmony.a2z.com/savings-agent-simulator/
// @match        https://gamma.console.harmony.a2z.com/savings-agent-simulator/
// @match        https://gamma.console.harmony.a2z.com/savings-agent-simulator/?page=dashboard
// @match        https://beta.console.harmony.a2z.com/savings-agent-simulator/?page=dashboard
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // Helper function to clean number inputs
    function cleanNumberInput(value) {
        return parseFloat(String(value).replace(/\s+/g, '')) || 0;
    }

    window.copyResult = function (elementId) {
        let text = document.getElementById(elementId).textContent;
        if (elementId === 'priceTotal') {
            text = '$' + parseFloat(text).toFixed(2);
        } else if (elementId === 'savingsResult') {
            text = parseFloat(text.replace('Savings: ', '')).toFixed(2) + '%';
           }
        navigator.clipboard.writeText(text).then(() => {
            const copyButton = document.querySelector(`#${elementId}`).nextElementSibling;
            const originalText = copyButton.textContent;
            copyButton.textContent = '✓';
            setTimeout(() => {
                copyButton.textContent = originalText;
            }, 1000);
        });
    };

    const styles = `
        <style>
            .calculator-wrapper {
                position: fixed;
                top: 20px;
                right: 20px;
                background: white;
                border: 1px solid #ccc;
                z-index: 10000;
                width: 200px;
                min-width: 180px;
                font-family: Arial, sans-serif;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                resize: both;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                font-size: 14px;
                max-height: 90vh;
            }

            .dragHandle {
                background: #ff9900;
                height: 8px;
                cursor: move;
                display: flex;
                justify-content: center;
                align-items: center;
                font-size: 0.7em;
                color: white;
                user-select: none;
                flex-shrink: 0;
            }

            .calculator-container {
                padding: 0.2em;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                flex-grow: 1;
                min-height: 0;
            }

            .calcHeader {
                cursor: pointer;
                font-weight: bold;
                padding: 0.3em;
                background: #f5f5f5;
                border-radius: 0.25em;
                margin-bottom: 0.3em;
                font-size: 0.9em;
                user-select: none;
                flex-shrink: 0;
            }

            .calcContent {
                display: none;
                   padding: 0.3em;
                margin-bottom: 0.3em;
                flex-shrink: 0;
            }

            .calcContent:last-child {
                margin-bottom: 0;
            }

            .savingsRow {
                display: flex;
                justify-co-content: space-between;
                margin-bottom: 0.3em;
                gap: 0.3em;
            }

            .savingsRow input {
                width: 48%;
                padding: 0.25em;
                border: 1px solid #ccc;
                border-radius: 0.25em;
                font-size: 0.75em;
            }

            .button-group {
                display: flex;
                gap: 0.3em;
                margin: 0.3em 0;
            }

            .button-group button {
                flex: 1;

                padding: 0.25em;
                font-size: 0.75em;
                border: 1px solid #ccc;
                border-radius: 0.25em;
                background: #f8f8f8;
                cursor: pointer;
                user-select: none;
            }

            .button-group button:hover {
                background: #e8e8e8;
            }

            .header-labels {
                display: flex;
                justify-content: space-between;
                padding: 0 0.3em;
                margin-bottom: 0.3em;
                font-weight: bold;
                font-size: 0.75em;
            }

            .header-labels span {
                width: 48%;
            }

            #priceInputs input {
                width: 100%;
                margin-bottom: 0.3em;
                padding: 0.25em;
                border: 1px solid #ccc;
                border-radius: 0.25em;
                font-size: 0.75em;
            }

            .info-text {
                font-size: 0.75em;
                margin-top: 0.3em;
            }

            .copy-button {
                cursor: pointer;
                margin-left: 0.3em;
                font-size: 0.9em;
                color: #0066c0;
                user-select: none;
            }

            .copy-button:hover {
                color: #c45500;
            }

            .result-container {
                display: flex;
                align-items: center;
                gap: 0.3em;
            }
        </style>
    `;

    const calculatorHTML = `
        <div class="dragHandle">• • •</div>
        <div class="calculator-container">
            <div id="savingsPercentageHeader" class="calcHeader">▼ Savings %</div>
            <div id="savingsPercentageContent" class="calcContent">
                <div class="header-labels">
                    <span>Price</span>
                    <span>Save</span>
                </div>
                <div id="savingsInputs">
                    <div class="savingsRow">
                        <input type="text" class="priceInput" placeholder="Price 1">
                        <input type="text" class="saveInput" placeholder="Save 1">
                    </div>
                    <div class="savingsRow">
                        <input type="text" class="priceInput" placeholder="Price 2">
                        <input type="text" class="saveInput" placeholder="Save 2">
                    </div>
                </div>
                <div class="button-group">
                    <button id="addSavingsField">+</button>
                    <button id="removeSavingsField">-</button>
                </div>
                <div class="button-group">
                    <button id="calcBtn">Calc %</button>
                    <button id="resetSavings">Reset</button>
                </div>
                <div class="info-text">
                    Items: <span id="savingsItemCount">2</span>
                    <div class="result-container">
                        <span id="savingsResult"></span>
                        <span class="copy-button" onclick="copyResult('savingsResult')">📋</span>
                    </div>
                </div>
            </div>

            <div id="priceTotalHeader" class="calcHeader">▼ Price Total</div>
            <div id="priceTotalContent" class="calcContent">
                <div id="priceInputs">
                    <input type="text" class="priceInput" placeholder="Enter price">
                </div>
                <div class="button-group">
                    <button id="addPriceField">+</button>
                    <button id="removePriceField">-</button>
                </div>
                <div class="button-group">
                    <button id="calculateTotal">Calc Total</button>
                    <button id="resetTotal">Reset</button>
                </div>
                <div class="info-text">
                    Items: <span id="itemCount">1</span>
                    <div class="result-container">
                        Total: $<span id="priceTotal">0.00</span>
                        <span class="copy-button" onclick="copyResult('priceTotal')">📋</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    const wrapper = document.createElement('div');
    wrapper.className = 'calculator-wrapper';
    wrapper.innerHTML = styles + calculatorHTML;
    document.body.appendChild(wrapper);

    // Input validation for numbers and spaces
    wrapper.addEventListener('input', (e) => {
        if (e.target.matches('input')) {
            // Allow only numbers, decimal point, and spaces
            e.target.value = e.target.value.replace(/[^\d.\s]/g, '');
        }
    });

    // Dragging logic
    let isDragging = false;
    let currentX, currentY, initialX, initialY;
    const dragHandle = wrapper.querySelector('.dragHandle');
    dragHandle.addEventListener('mousedown', (e) => {
        isDragging = true;
        initialX = e.clientX - wrapper.offsetLeft;
        initialY = e.clientY - wrapper.offsetTop;
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        currentX = e.clientX - initialX;
        currentY = e.clientY - initialY;
        wrapper.style.left = `${Math.max(0, currentX)}px`;
        wrapper.style.top = `${Math.max(0, currentY)}px`;
        wrapper.style.right = 'auto';
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
    });

    // Toggle logic
    function toggleCalculator(header, content) {
        const isOpen = content.style.display !== 'none';
        content.style.display = isOpen ? 'none' : 'block';
        header.textContent = (isOpen ? '▼' : '▲') + header.textContent.slice(1);
    }

    // Set default visibility
    document.getElementById('savingsPercentageContent').style.display = 'none';
    document.getElementById('priceTotalContent').style.display = 'none';

    // Toggle setup
    document.getElementById('savingsPercentageHeader').addEventListener('click', () =>
        toggleCalculator(document.getElementById('savingsPercentageHeader'), document.getElementById('savingsPercentageContent'))
    );
    document.getElementById('priceTotalHeader').addEventListener('click', () =>
        toggleCalculator(document.getElementById('priceTotalHeader'), document.getElementById('priceTotalContent'))
    );

    // Savings logic
    const savingsInputs = document.getElementById('savingsInputs');
    document.getElementById('addSavingsField').onclick = () => {
        const rowCount = savingsInputs.children.length + 1;
        const row = document.createElement('div');
        row.className = 'savingsRow';
        row.innerHTML = `
            <input type="text" class="priceInput" placeholder="Price ${rowCount}">
            <input type="text" class="saveInput" placeholder="Save ${rowCount}">
        `;
        savingsInputs.appendChild(row);
        updateSavingsItemCount();
    };

    document.getElementById('removeSavingsField').onclick = () => {
        if (savingsInputs.children.length > 2) {
            savingsInputs.removeChild(savingsInputs.lastChild);
            updateSavingsItemCount();
        }
    };

    document.getElementById('calcBtn').onclick = () => {
        const rows = document.getElementsByClassName('savingsRow');
        let totalPrice = 0, totalSavings = 0;
        for (let row of rows) {
            totalPrice += cleanNumberInput(row.querySelector('.priceInput').value);
            totalSavings += cleanNumberInput(row.querySelector('.saveInput').value);
        }
        if (totalPrice > 0) {
            const percent = (totalSavings / totalPrice) * 100;
            document.getElementById('savingsResult').textContent = `Savings: ${percent.toFixed(2)}%`;
        } else {
            document.getElementById('savingsResult').textContent = '';
        }
    };

    document.getElementById('resetSavings').onclick = () => {
        while (savingsInputs.children.length > 2) savingsInputs.removeChild(savingsInputs.lastChild);
        [...savingsInputs.getElementsByTagName('input')].forEach(input => input.value = '');
        document.getElementById('savingsResult').textContent = '';
        updateSavingsItemCount();
    };

    function updateSavingsItemCount() {
        document.getElementById('savingsItemCount').textContent = savingsInputs.children.length;
    }

    // Price logic
    const priceInputs = document.getElementById('priceInputs');
    document.getElementById('addPriceField').onclick = () => {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'priceInput';
        input.placeholder = 'Enter price';
        priceInputs.appendChild(input);
        updateItemCount();
    };

    document.getElementById('removePriceField').onclick = () => {
        if (priceInputs.children.length > 1) {
            priceInputs.removeChild(priceInputs.lastChild);
            updateItemCount();
        }
    };

    document.getElementById('calculateTotal').onclick = () => {
        let total = 0;
        document.querySelectorAll('#priceInputs .priceInput').forEach(input => {
            total += cleanNumberInput(input.value);
        });
        document.getElementById('priceTotal').textContent = total.toFixed(2);
    };

    document.getElementById('resetTotal').onclick = () => {
        while (priceInputs.children.length > 1) priceInputs.removeChild(priceInputs.lastChild);
        priceInputs.children[0].value = '';
        document.getElementById('priceTotal').textContent = '0.00';
        updateItemCount();
    };

    function updateItemCount() {
        document.getElementById('itemCount').textContent = priceInputs.children.length;
    }

    // Resize-based scaling
    const baseWidth = 200;
    const resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {
            const width = entry.contentRect.width;
            const scale = Math.max(0.6, Math.min(1.5, width / baseWidth));
            wrapper.style.fontSize = `${scale * 14}px`;
        }
    });
    resizeObserver.observe(wrapper);
})();
