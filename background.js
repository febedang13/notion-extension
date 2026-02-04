chrome.tabs.onActivated.addListener((activeInfo) => {
    displayButton(activeInfo.tabId);
});
chrome.tabs.onUpdated.addListener(async (tabId) => {
    await chrome.sidePanel.setOptions({
        tabId,
        enabled: false
    });
    displayButton(tabId);
});

chrome.runtime.onMessage.addListener(
    function (request, sender, sendResponse) {
        if (request.message === "open")
            chrome.sidePanel.open({ tabId: request.tabId });
        sendResponse({ message: "opened" });
    }
);

async function displayButton(tabId) {
    const tab = await chrome.tabs.get(tabId);
    const regex = /mydramalist.com\/\d/;
    if (!regex.test(tab.url)) {
        return;
    }

    await chrome.sidePanel.setOptions({
        tabId,
        path: 'sidepanel/index.html',
        enabled: true
    });
    
    await chrome.scripting.executeScript({
        target: { tabId },
        func: dramaPage,
        args: [tabId]
    });
}

function dramaPage(tabId) {
    const notionBtn = document.getElementsByClassName("notion-btn")[0];

    if (!notionBtn) {
        const notionBtn = document.createElement("img");

        notionBtn.src = chrome.runtime.getURL("assets/notion-icon48.png");
        notionBtn.className = "notion-btn";
        notionBtn.title = "click to add to notion";
        notionBtn.style.width = "30px";
        notionBtn.style.height = "30px";
        notionBtn.style.cursor = "pointer";
        notionBtn.style.marginLeft = "10px";

        const coverId = document.querySelector("div.film-cover a.block").getAttribute("href").split("/")[2];
        const title = document.querySelector("h1.film-title").innerText.trim();
        const episodes = document.evaluate(".//b[contains(text(), 'Episode')]", document.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.nextSibling.textContent.trim();
        const dateRange = document.evaluate(".//b[text()='Aired:']", document.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.nextSibling.textContent.trim();
        const release = dateRange.split(" - ")[0];

        titleSection = document.querySelector("h1.film-title");
        titleSection.insertBefore(notionBtn, titleSection.firstChild.nextSibling);
        notionBtn.addEventListener("click", (e) => {
            chrome.runtime.sendMessage({ message: "open", tabId: tabId })
        });
        
        chrome.runtime.onMessage.addListener(
            function (request, sender, sendResponse) {
                const elements = {
                    coverId: coverId, 
                    title: title, 
                    episodes: episodes,
                    release: release
                };
                sendResponse(elements);
            }
        );


    }
};