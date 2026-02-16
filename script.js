let searchData = null;
let filteredResults = [];
let selectedProviders = new Set();
let selectedCategories = new Set();
let searchTimeout = null;
let lastQuery = '';
let lastProviderCount = 0;
let lastCategoryCount = 0;

const MAX_RESULTS = 100;

async function loadData() {
    try {
        const response = await fetch('search_data.json');
        searchData = await response.json();
        
        selectedProviders = new Set(searchData.providers);
        selectedCategories = new Set(searchData.categories);
        lastProviderCount = selectedProviders.size;
        lastCategoryCount = selectedCategories.size;
        
        renderFilters();
        performSearch();
    } catch (error) {
        console.error('Error loading ', error);
        document.getElementById('resultsGrid').innerHTML = 
            '<div class="no-results">Error loading data.</div>';
    }
}

function renderFilters() {
    const providerContainer = document.getElementById('providerFilters');
    const categoryContainer = document.getElementById('categoryFilters');
    
    providerContainer.innerHTML = searchData.providers.map(p => 
        `<button class="filter-btn active" data-type="provider" data-value="${p}" onclick="toggleFilter('provider', '${p}')">${p}</button>`
    ).join('');
    
    categoryContainer.innerHTML = searchData.categories.map(c => 
        `<button class="filter-btn active" data-type="category" data-value="${c}" onclick="toggleFilter('category', '${c}')">${c}</button>`
    ).join('');
}

function toggleFilter(type, value) {
    const set = type === 'provider' ? selectedProviders : selectedCategories;
    const btn = document.querySelector(`[data-type="${type}"][data-value="${value}"]`);
    
    if (set.has(value)) {
        set.delete(value);
        btn.classList.remove('active');
    } else {
        set.add(value);
        btn.classList.add('active');
    }
    
    lastProviderCount = selectedProviders.size;
    lastCategoryCount = selectedCategories.size;
    performSearch();
}

function selectAll(type) {
    const set = type === 'provider' ? selectedProviders : selectedCategories;
    const values = type === 'provider' ? searchData.providers : searchData.categories;
    
    values.forEach(v => set.add(v));
    
    document.querySelectorAll(`[data-type="${type}"]`).forEach(btn => {
        btn.classList.add('active');
    });
    
    lastProviderCount = selectedProviders.size;
    lastCategoryCount = selectedCategories.size;
    performSearch();
}

function clearAll(type) {
    const set = type === 'provider' ? selectedProviders : selectedCategories;
    set.clear();
    
    document.querySelectorAll(`[data-type="${type}"]`).forEach(btn => {
        btn.classList.remove('active');
    });
    
    lastProviderCount = selectedProviders.size;
    lastCategoryCount = selectedCategories.size;
    performSearch();
}

function performSearch() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    
    // Debounce - wait 150ms after user stops typing
    if (searchTimeout) clearTimeout(searchTimeout);
    
    // Skip if nothing changed
    if (query === lastQuery && 
        lastProviderCount === selectedProviders.size && 
        lastCategoryCount === selectedCategories.size) {
        return;
    }
    
    searchTimeout = setTimeout(() => {
        lastQuery = query;
        filterAndRender(query);
    }, 150);
}

function filterAndRender(query) {
    const startTime = performance.now();
    
    filteredResults = [];
    const queryParts = query ? query.split(/[\s.]+/).filter(p => p.length > 0) : [];
    
    // Pre-compute filter sets for faster lookup
    const providerSet = selectedProviders;
    const categorySet = selectedCategories;
    
    // Single pass through data
    for (const entry of searchData.entries) {
        // Fast filter check
        if (!providerSet.has(entry.provider)) continue;
        if (!categorySet.has(entry.category)) continue;
        
        // Fast query match
        if (queryParts.length > 0) {
            let matches = true;
            const providerLower = entry.provider.toLowerCase();
            const categoryLower = entry.category.toLowerCase();
            const classLower = entry.class.toLowerCase();
            const fullLower = entry.full.toLowerCase();
            
            for (const part of queryParts) {
                if (!providerLower.includes(part) && 
                    !categoryLower.includes(part) && 
                    !classLower.includes(part) && 
                    !fullLower.includes(part)) {
                    matches = false;
                    break;
                }
            }
            
            if (!matches) continue;
        }
        
        // Calculate score
        entry._score = queryParts.length > 0 ? getMatchScore(entry, queryParts) : 1;
        filteredResults.push(entry);
    }
    
    // Sort and limit
    filteredResults.sort((a, b) => b._score - a._score);
    const displayResults = filteredResults.slice(0, MAX_RESULTS);
    
    renderResults(displayResults, filteredResults.length);
    
    console.log(`Search took ${Math.round(performance.now() - startTime)}ms`);
}

function getMatchScore(entry, queryParts) {
    let score = 0;
    const providerLower = entry.provider.toLowerCase();
    const categoryLower = entry.category.toLowerCase();
    const classLower = entry.class.toLowerCase();
    const fullLower = entry.full.toLowerCase();
    
    for (const part of queryParts) {
        if (classLower === part) score += 150;
        else if (classLower.includes(part)) score += 75;
        
        if (providerLower === part) score += 100;
        else if (providerLower.includes(part)) score += 50;
        
        if (categoryLower === part) score += 100;
        else if (categoryLower.includes(part)) score += 50;
        
        if (fullLower.includes(part)) score += 25;
    }
    
    return score;
}

function renderResults(results, totalCount) {
    const grid = document.getElementById('resultsGrid');
    const count = document.getElementById('resultsCount');
    
    count.textContent = `${results.length}${totalCount > MAX_RESULTS ? `/${totalCount}` : ''} results`;
    
    if (results.length === 0) {
        grid.innerHTML = '<div class="no-results">No results found.</div>';
        return;
    }
    
    // Use document fragment for faster DOM updates
    const fragment = document.createDocumentFragment();
    
    results.forEach(entry => {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.onclick = () => copyToClipboard(entry.full);
        
        const iconHtml = entry.icon 
            ? `<img src="${entry.icon}" alt="${entry.class}" onerror="this.parentElement.innerHTML='<div class=\\'no-icon\\'>No Icon</div>'">`
            : `<div class="no-icon">No Icon</div>`;
        
        card.innerHTML = `
            <div class="result-icon">${iconHtml}</div>
            <div class="result-info">
                <div class="provider">${entry.provider}</div>
                <div class="category">${entry.category}</div>
                <div class="class">${entry.class}</div>
                <div class="import-path">${entry.full}</div>
                <div class="copy-hint">Click to copy</div>
            </div>
        `;
        
        fragment.appendChild(card);
    });
    
    grid.innerHTML = '';
    grid.appendChild(fragment);
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast(`Copied: ${text}`);
    }).catch(() => {
        showToast('Failed to copy');
    });
}

function copyAllResults() {
    if (filteredResults.length === 0) {
        showToast('No results to copy');
        return;
    }
    
    const allPaths = filteredResults.slice(0, MAX_RESULTS).map(r => r.full).join('\n');
    navigator.clipboard.writeText(allPaths).then(() => {
        showToast(`Copied ${filteredResults.length} paths`);
    });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Throttled input listener
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', performSearch);

document.getElementById('clearBtn').addEventListener('click', () => {
    searchInput.value = '';
    lastQuery = '';
    performSearch();
    searchInput.focus();
});

document.getElementById('copyAllBtn').addEventListener('click', copyAllResults);

document.addEventListener('DOMContentLoaded', loadData);