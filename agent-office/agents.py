# The agents live here, in Python running in the browser.
# office.js only draws. Python decides who works, who waits and what is said.
import asyncio
from pyscript import document, window, when
from pyscript.ffi import create_proxy

AGENTS = {
    "mira": {"name": "Mira", "jobs": ["Watching camera 2", "Counting parcels", "Checking the loading bay"]},
    "otto": {"name": "Otto", "jobs": ["Writing the daily report", "Sorting new orders", "Updating the stock list"]},
    "juno": {"name": "Juno", "jobs": ["Answering a customer", "Planning deliveries", "Calling a driver"]},
}
ORDER = ["mira", "otto", "juno"]
done = 14
waiting = None


def el(name):
    return document.getElementById(name)


def log(who, text):
    li = document.createElement("li")
    b = document.createElement("b")
    b.textContent = who + " "
    li.appendChild(b)
    li.appendChild(document.createTextNode(text))
    box = el("log")
    box.insertBefore(li, box.firstChild)
    while box.children.length > 12:
        box.removeChild(box.lastChild)


def set_state(key, state, text):
    AGENTS[key]["state"] = state
    AGENTS[key]["text"] = text
    window.office.setState(key, state, text)
    el("m-work").textContent = str(sum(1 for a in AGENTS.values() if a.get("state") == "working"))
    el("m-done").textContent = str(done)


def ask_for_help(key):
    global waiting
    waiting = key
    set_state(key, "alert", "Needs you")
    log(AGENTS[key]["name"], "found a parcel in the wrong lane. Can I move it?")
    el("needs").disabled = False
    el("needs").textContent = AGENTS[key]["name"] + " needs you"


@when("click", "#needs")
def approve(event):
    global waiting, done
    if not waiting:
        return
    key, waiting = waiting, None
    done += 1
    window.office.focus(key)
    set_state(key, "working", "Moving the parcel")
    log("You", "approved it.")
    el("needs").disabled = True
    el("needs").textContent = "All clear"


@when("click", ".ask")
def answer(event):
    if event.currentTarget.dataset.q == "status":
        log("Office", ". ".join(a["name"] + ": " + a["text"].lower() for a in AGENTS.values()) + ".")
    elif waiting:
        window.office.focus(waiting)
        log("Office", AGENTS[waiting]["name"] + " is waiting for your answer.")
    else:
        log("Office", "Nothing urgent right now.")


def picked(event):
    a = AGENTS[str(event.detail)]
    log(a["name"], "right now: " + a["text"].lower() + ".")


async def run():
    global done
    while not getattr(window, "office", None):
        await asyncio.sleep(0.1)
    document.addEventListener("agent", create_proxy(picked))
    for key in ORDER:
        set_state(key, "working", AGENTS[key]["jobs"][0])
    log("Office", "is open. Click an agent to look closer.")
    el("needs").textContent = "All clear"
    step = 0
    while True:
        await asyncio.sleep(5)
        step += 1
        key = ORDER[step % 3]
        if key == waiting:
            continue
        if step % 6 == 1 and not waiting:
            ask_for_help("mira")
        elif AGENTS[key]["state"] == "working" and step % 3 == 2:
            done += 1
            set_state(key, "idle", "Taking a short break")
            log(AGENTS[key]["name"], "finished a task.")
        else:
            set_state(key, "working", AGENTS[key]["jobs"][step % 3])


asyncio.create_task(run())
