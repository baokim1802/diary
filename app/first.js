// Applies the saved colors before the first paint, so there is no flash.
document.documentElement.dataset.theme = localStorage.getItem('diary:theme') ?? '';
