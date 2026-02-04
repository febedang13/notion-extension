import { saveToNotion } from "../utils/saveToNotion.js";

let dramaElements, mdlURL;
let selectedGenres = [];

const coverElement = document.getElementById("cover");
const titleElement = document.getElementById("title");
const romajiElement = document.getElementById("romaji");
const episodesElement = document.getElementById("episodes");
const dateElement = document.getElementById("release");
const castElement = document.getElementById("cast");
const watchedElement = document.getElementById("watched");

const genreContainer = document.getElementById("genre-container");
const genreList = ["Action", "Comedy", "Crime", "Family", "Fantasy", "Historical", "Horror", "Investigation", "Legal",
    "Life", "Medical", "Melodrama", "Military", "Music", "Musical", "Mystery", "Office", "Period", "Political", "Romance",
    "Science Fiction", "Sports", "Thriller", "Youth"];

for (const genre of genreList) {
    const button = document.createElement("button");
    button.className = "btn-custom";
    button.innerText = genre;
    button.addEventListener("click", (e) => genreClick(e.target));
    genreContainer.appendChild(button);
}

document.getElementById("notion-add").addEventListener("click", addToNotion);

chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    mdlURL = tabs[0].url;
    chrome.tabs.sendMessage(tabs[0].id, { data: "hello" }, response => {
        dramaElements = response;
        initializePanel();
    });
});

function initializePanel() {
    const coverImg = document.createElement("img");
    coverImg.src = `https://i.mydramalist.com/${dramaElements.coverId}f.jpg`;
    coverElement.appendChild(coverImg);

    titleElement.value = dramaElements.title;
    episodesElement.value = dramaElements.episodes;
    dateElement.valueAsDate = new Date(dramaElements.release);
}

function genreClick(genre) {
    if (selectedGenres.includes(genre.innerText)) {
        const i = selectedGenres.findIndex(x => x == genre.innerText);
        selectedGenres.splice(i, 1);
        genre.classList.remove("select");
    } else {
        selectedGenres.push(genre.innerText);
        genre.classList.add("select");
    }
}

async function addToNotion() {
    let bodyData = {
        "cover": {
            "external": {
                "url": coverElement.querySelector("img").src
            }
        },
        "parent": {
            "database_id": process.env.NOTION_DATABASE_ID
        },
        "properties": {
            "Episodes": {
                "number": parseInt(episodesElement.value)
            },
            "Watched": {
                "number": parseInt(watchedElement.value)
            },
            "URL": {
                "url": mdlURL
            },
            "Title (Romaji)": {
                "rich_text": [
                    {
                        "text": {
                            "content": romajiElement.value
                        }
                    }
                ]
            },
            "Release Date": {
                "date": {
                    "start": dateElement.value
                }
            },
            "Genre": {
                "multi_select": multiSelectFormat(selectedGenres)
            },
            "Lead Cast": {
                "multi_select": multiSelectFormat(castElement.value.split(", "))
            },
            "Title (English)": {
                "title": [
                    {
                        "text": {
                            "content": titleElement.value
                        }
                    }
                ]
            },
            "Status": {
                "status": {
                    "name": "watching"
                }
            }
        }
    };

    try {
        const response = await saveToNotion(
            bodyData,
            process.env.NOTION_KEY
        );
        const modal = document.querySelector("div.modal-background");
        modal.querySelector("span").innerText = titleElement.value;
        modal.style.display = "block";
        setTimeout(function () {
            window.close();
        }, 2000);
    } catch (error) {
        console.error("Failed to save drama to Notion:", error);
    }
}

function multiSelectFormat(list) {
    const newList = [];
    for (const elem of list) {
        const propObject = { "name": elem };
        newList.push(propObject);
    }

    return newList;
}