document.addEventListener('DOMContentLoaded', () => {
    // Controls
    const lengthSlider = document.getElementById('length-slider');
    const lengthVal = document.getElementById('length-val');
    const presetBtns = document.querySelectorAll('.preset-btn');
    
    // Checkboxes
    const optUpper = document.getElementById('opt-uppercase');
    const optLower = document.getElementById('opt-lowercase');
    const optNum = document.getElementById('opt-numbers');
    const optSym = document.getElementById('opt-symbols');
    const checkboxes = [optUpper, optLower, optNum, optSym];

    // Displays
    const passwordDisplay = document.getElementById('password-display');
    const entropyBar = document.getElementById('entropy-bar');
    const entropyVal = document.getElementById('entropy-val');
    const statEntropy = document.getElementById('stat-entropy');
    const statPool = document.getElementById('stat-pool');
    const statTime = document.getElementById('stat-time');
    
    const strengthText = document.getElementById('strength-text');
    const badgeStrength = document.getElementById('badge-strength');
    const bars = [
        document.getElementById('bar-1'),
        document.getElementById('bar-2'),
        document.getElementById('bar-3'),
        document.getElementById('bar-4')
    ];

    const tagUpper = document.querySelector('.tag-upper');
    const tagLower = document.querySelector('.tag-lower');
    const tagNumber = document.querySelector('.tag-number');
    const tagSymbol = document.querySelector('.tag-symbol');

    // History
    const historyList = document.getElementById('history-list');
    const btnClearHistory = document.getElementById('btn-clear-history');
    let history = [];

    // Buttons
    const btnGenerate = document.getElementById('btn-generate');
    const btnCopy = document.getElementById('btn-copy');
    const btnSave = document.getElementById('btn-save');
    const toast = document.getElementById('toast');

    // Char sets
    const chars = {
        upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        lower: 'abcdefghijklmnopqrstuvwxyz',
        number: '0123456789',
        symbol: '!@#$%^&*()_+~`|}{[]:;?><,./-='
    };

    let currentPasswordRaw = '';

    // Init
    generatePassword();

    // Event Listeners
    lengthSlider.addEventListener('input', (e) => {
        lengthVal.innerText = e.target.value;
        updatePresetsUI(e.target.value);
        generatePassword();
    });

    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const len = btn.getAttribute('data-len');
            lengthSlider.value = len;
            lengthVal.innerText = len;
            updatePresetsUI(len);
            generatePassword();
        });
    });

    checkboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            if (!optUpper.checked && !optLower.checked && !optNum.checked && !optSym.checked) {
                cb.checked = true; // prevent all unchecked
            }
            generatePassword();
        });
    });

    btnGenerate.addEventListener('click', generatePassword);

    btnCopy.addEventListener('click', () => copyToClipboard(currentPasswordRaw));

    btnSave.addEventListener('click', () => {
        if (!currentPasswordRaw) return;
        if (history.includes(currentPasswordRaw)) return;
        
        history.unshift(currentPasswordRaw);
        if (history.length > 5) history.pop(); // Keep only last 5
        renderHistory();
        showToast("Sauvegardé !");
    });

    btnClearHistory.addEventListener('click', () => {
        history = [];
        renderHistory();
    });

    // Functions
    function updatePresetsUI(len) {
        presetBtns.forEach(b => b.classList.remove('active'));
        const matchingBtn = document.querySelector(`.preset-btn[data-len="${len}"]`);
        if (matchingBtn) matchingBtn.classList.add('active');
    }

    function generatePassword() {
        const length = parseInt(lengthSlider.value);
        let pool = '';
        let poolSize = 0;
        
        if (optUpper.checked) { pool += chars.upper; poolSize += chars.upper.length; }
        if (optLower.checked) { pool += chars.lower; poolSize += chars.lower.length; }
        if (optNum.checked) { pool += chars.number; poolSize += chars.number.length; }
        if (optSym.checked) { pool += chars.symbol; poolSize += chars.symbol.length; }

        statPool.innerText = poolSize;

        let password = '';
        const mandatory = [];
        if (optUpper.checked) mandatory.push(chars.upper[Math.floor(Math.random() * chars.upper.length)]);
        if (optLower.checked) mandatory.push(chars.lower[Math.floor(Math.random() * chars.lower.length)]);
        if (optNum.checked) mandatory.push(chars.number[Math.floor(Math.random() * chars.number.length)]);
        if (optSym.checked) mandatory.push(chars.symbol[Math.floor(Math.random() * chars.symbol.length)]);

        const rem = length - mandatory.length;
        for (let i = 0; i < rem; i++) {
            password += pool[Math.floor(Math.random() * pool.length)];
        }

        password += mandatory.join('');
        
        // Shuffle
        let passArr = password.split('');
        for (let i = passArr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [passArr[i], passArr[j]] = [passArr[j], passArr[i]];
        }
        password = passArr.join('');
        currentPasswordRaw = password;

        renderPasswordAndTags(password);
        calculateStats(password, poolSize);
    }

    function renderPasswordAndTags(pwd) {
        let html = '';
        let counts = { u:0, l:0, n:0, s:0 };

        for(let i=0; i<pwd.length; i++) {
            let c = pwd[i];
            if (chars.upper.includes(c)) { html += `<span class="char-upper">${c}</span>`; counts.u++; }
            else if (chars.lower.includes(c)) { html += `<span class="char-lower">${c}</span>`; counts.l++; }
            else if (chars.number.includes(c)) { html += `<span class="char-num">${c}</span>`; counts.n++; }
            else { html += `<span class="char-sym">${c === '<' ? '&lt;' : c === '>' ? '&gt;' : c}</span>`; counts.s++; }
        }

        passwordDisplay.innerHTML = html;
        
        tagUpper.innerText = `A-Z: ${counts.u}`;
        tagLower.innerText = `a-z: ${counts.l}`;
        tagNumber.innerText = `0-9: ${counts.n}`;
        tagSymbol.innerText = `!@#: ${counts.s}`;
    }

    function calculateStats(pwd, poolSize) {
        // Entropy = L * log2(R)
        const entropy = Math.floor(pwd.length * Math.log2(poolSize));
        entropyVal.innerText = `${entropy} bits`;
        statEntropy.innerText = entropy;
        
        let percentage = Math.min(100, (entropy / 128) * 100);
        entropyBar.style.width = `${percentage}%`;

        // Strength evaluation
        let strength = 0;
        if (entropy > 40) strength = 1;
        if (entropy > 60) strength = 2;
        if (entropy > 80) strength = 3;
        if (entropy > 100) strength = 4;

        updateStrengthUI(strength);

        // Crack time approx
        // Assuming 100 billion guesses per sec (10^11)
        const guesses = Math.pow(2, entropy);
        const seconds = guesses / 1e11;
        
        let timeStr = '<i class="fa-solid fa-infinity"></i>';
        if (seconds < 1) timeStr = "Instant";
        else if (seconds < 60) timeStr = "< 1 min";
        else if (seconds < 3600) timeStr = `${Math.floor(seconds/60)} mins`;
        else if (seconds < 86400) timeStr = `${Math.floor(seconds/3600)} h`;
        else if (seconds < 31536000) timeStr = `${Math.floor(seconds/86400)} j`;
        else if (seconds < 3153600000) timeStr = `${Math.floor(seconds/31536000)} ans`;
        else timeStr = "Siècles";

        statTime.innerHTML = timeStr;
    }

    function updateStrengthUI(str) {
        bars.forEach(b => b.style.backgroundColor = 'var(--bg-input)');
        let color = '';
        let label = '';
        
        if (str <= 1) { color = '#EF4444'; label = 'Faible'; }
        else if (str === 2) { color = '#F59E0B'; label = 'Moyen'; }
        else if (str === 3) { color = '#3B82F6'; label = 'Fort'; }
        else { color = '#10B981'; label = 'Très fort'; }

        for(let i=0; i<str; i++) {
            bars[i].style.backgroundColor = color;
        }
        if (str === 0) bars[0].style.backgroundColor = color; // minimum visible

        strengthText.innerText = label;
        strengthText.style.color = color;
        
        badgeStrength.innerText = label.toUpperCase();
        badgeStrength.style.backgroundColor = color;
        badgeStrength.style.color = (str === 2 || str === 3 || str === 4) ? '#111' : '#fff';
    }

    function renderHistory() {
        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">Aucun mot de passe sauvegardé</div>';
            return;
        }
        
        historyList.innerHTML = '';
        history.forEach(pwd => {
            const div = document.createElement('div');
            div.className = 'history-item';
            div.innerHTML = `
                <span class="pass">${pwd}</span>
                <button class="copy-hist"><i class="fa-regular fa-copy"></i></button>
            `;
            div.querySelector('button').addEventListener('click', () => copyToClipboard(pwd));
            historyList.appendChild(div);
        });
    }

    async function copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            showToast("Copié !");
        } catch (e) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            textarea.remove();
            showToast("Copié !");
        }
    }

    function showToast(msg) {
        toast.innerText = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2000);
    }
});
