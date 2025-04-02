const track = document.getElementById("slider");
let clickStartTime;

const handleOnDown = (e) => {

    track.dataset.mouseDownAt = e.clientX;
    clickStartTime = new Date().getTime();
};

const handleOnUp = (e) => {

    track.dataset.mouseDownAt = "0";
    track.dataset.prevPercentage = track.dataset.percentage;
    const clickDuration = new Date().getTime() - clickStartTime;
    if (clickDuration < 150) { 
        const target = e.target.closest('.photo');
        if (target) {
            const link = target.getAttribute('data-link');
            if (link) {
                window.open(link, '_blank');
            }
        }
    }
};

const handleOnMove = (e) => {
 
 
    if ( window.innerWidth < 800 || track.dataset.mouseDownAt === "0") return;
    const mouseDelta = parseFloat(track.dataset.mouseDownAt) - e.clientX;
    const maxDelta = window.innerWidth;

    const percentage = (mouseDelta / maxDelta) * -100,
        nextPercentageUnconstrained = 
            parseFloat(track.dataset.prevPercentage) + percentage,
        nextPercentage =
            Math.max(Math.min(nextPercentageUnconstrained, 0), -70);

    track.dataset.percentage = nextPercentage;
    
    track.animate({
        transform: `translateX(${nextPercentage}%)`
    }, { duration: 1200, fill: "forwards" });
};

const handleOnWheel = (e) => {
 
if (window.innerWidth < 800) return;
    const delta = e.deltaY;
    const maxDelta = window.innerWidth;

    const percentage = (delta / maxDelta) * -100,
        nextPercentageUnconstrained = 
            parseFloat(track.dataset.prevPercentage) + percentage,
        nextPercentage =
            Math.max(Math.min(nextPercentageUnconstrained, 0), -70);

    track.dataset.percentage = nextPercentage;
    track.dataset.prevPercentage = nextPercentage;

    track.animate({
        transform: `translateX(${nextPercentage}%)`
    }, { duration: 1200, fill: "forwards" });
};

window.onmousedown = (e) => handleOnDown(e);


window.ontouchstart = (e) => { 
    if (window.innerWidth < 800) handleOnDown(e);
};

window.onmouseup = (e) => handleOnUp(e);
window.ontouchcancel = (e) => handleOnUp(e);


window.ontouchend = (e) => {
    if (window.innerWidth < 800) handleOnUp(e);
};

window.onmousemove = (e) => handleOnMove(e);

window.ontouchmove = (e) => {
    if (window.innerWidth < 800) handleOnMove(e);
};

window.onwheel = (e) => handleOnWheel(e);