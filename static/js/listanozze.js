function parseCsv(text) {
  var rows = [], row = [], field = '', quoted = false;
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { quoted = false; }
      else { field += c; }
    } else if (c === '"') { quoted = true; }
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') { i++; }
      row.push(field); field = '';
      if (row.some(function(value) { return value !== ''; })) { rows.push(row); }
      row = [];
    } else { field += c; }
  }
  row.push(field);
  if (row.some(function(value) { return value !== ''; })) { rows.push(row); }
  return rows;
}

$(function(){
  fetch('static/images/listanozze/listanozze.csv')
    .then(function(response) {
      if (!response.ok) { throw new Error('Lista nozze non disponibile'); }
      return response.text();
    })
    .then(function(text) {
      parseCsv(text).slice(1).forEach(function(cols) {
        addGift({File: cols[0], Nome: cols[1], Descrizione: cols[2], Costo: cols[3]});
      });
    })
    .catch(function(error) { console.log(error); })
    .finally(createWall);
})

var elements = `
<div class='gift-cell' style='width:{width}px; height: {height}px; background-image: url(static/images/listanozze/{imgfilename})'>
  <div class='gift-window' id='gift-window-{index}'>
    <div class='container-fluid gift-content'>
      <span class='gift-close'>&times;</span>
      <p class='gift-text'><strong>{Nome oggetto}</strong></p>
      <p class='gift-text'>{Descrizione}</p>
      <p class='gift-text'>{Costo}€</p>
        <br>
      <div class="text-left">
      <p>Se vuoi contribuire a questo regalo puoi fare un bonifico a:</p>
      <p><strong>Intestatario:</strong><br> Benedetta Rossi
         <br><strong>Causale:</strong><br> regalo di nozze Manu e Albi - LaTuaFirma
         <br><strong>IBAN:</strong> <br><a class="dark-link copy-link">IT61M0538737381000042042522</a></p>
      </div>
      <div class="position-relative">
        <button class='btn body-btn msg-btn' type='button'>Fatto! <i class="fas fa-heart"></i></button>
      </div>
    </div>
  </div>
  <button class='btn body-btn gift-btn' onclick="openGiftWindow({index})" ontouchstart="$(this).trigger('click')"><i class="fa fa-gift" aria-hidden="true"></i> Regala!</button>
</div>
`;

var hfactor = 2.5, wfactor = 1.5;
var w = 250, h = 250;
var counter = 0;

function addGift(regalo) {
  var imgname   = regalo["File"];
  var giftname  = regalo["Nome"];
  var giftdescr = regalo["Descrizione"];
  var giftcost  = regalo["Costo"];
  htmlcode = elements.replace(/\{height\}/g, h).replace(/\{windoheight\}/g, h*hfactor).replace(/\{width\}/g, w)
                     .replace(/\{windowidth\}/g, w*wfactor).replaceAll("{imgfilename}", imgname)
                     .replaceAll("{Nome oggetto}", giftname).replaceAll("{Descrizione}", giftdescr)
                     .replaceAll("{Costo}", giftcost).replaceAll("{index}", counter);
  $("#freewall").append(htmlcode);
  counter += 1;
};


/*
function makeGiftWindow() {
  var listgifts = document.querySelectorAll(".gift-cell");
  var modalName = "gift-window";
  var btnName = "gift-btn";
  var closeName = "gift-close";
  var innerbtnName = "msg-btn";

  limitItem = listgifts.length;
  console.log("number of gifts", limitItem);
  for (var i = 0; i < limitItem; ++i) {
    var n = (i+1).toString();
    
    // Get the modal
    console.log(modalName.concat(n));
    var modal = document.getElementsById(modalName.concat(n));

    // Get the button that opens the modal
    var btn = document.getElementsByClassName(btnName)[i];//.concat(n));
    var innerbtn = document.getElementsByClassName(innerbtnName)[i];//.concat(n));

    // Get the <span> element that closes the modal
    var span = document.getElementsByClassName(closeName)[i];

    // When the user clicks the button, open the modal 
    btn.onclick = function() {
      modal.style.display = "block";
    }

    // When the user clicks on <span> (x), close the modal
    span.onclick = function() {
      modal.style.display = "none";
    }

    // When the user clicks anywhere outside of the modal, close it
    window.onclick = function(event) {
      if (event.target == modal) {
        modal.style.display = "none";
      }
      if (event.target.closest('.msg-btn') == innerbtn) {
        modal.style.display = "none";
        // smoothly scroll
        var el = document.getElementById("thanks");
        $('html, body').animate({
          scrollTop: (el.offsetTop - 98)
        }, 1000, "easeInOutExpo");
      }
    }
  }
};
*/
function openGiftWindow(i) {
  var listgifts = document.querySelectorAll(".gift-cell");
  var modalName = "gift-window";
  var btnName = "gift-btn";
  var closeName = "gift-close";
  var innerbtnName = "msg-btn";

  limitItem = listgifts.length;
  console.log("number of gifts", limitItem);
    var n = (i+1).toString();
    
    // Get the modal
    console.log(modalName.concat(n));
    var modal = document.getElementsByClassName(modalName)[i];

    // Get the button that opens the modal
    var btn = document.getElementsByClassName(btnName)[i];//.concat(n));
    var innerbtn = document.getElementsByClassName(innerbtnName)[i];//.concat(n));

    // Get the <span> element that closes the modal
    var span = document.getElementsByClassName(closeName)[i];

    // When the user clicks the button, open the modal 
    //btn.onclick = function() {
    modal.style.display = "block";
    //}

    // When the user clicks on <span> (x), close the modal
    span.onclick = function() {
      modal.style.display = "none";
    }

    // When the user clicks anywhere outside of the modal, close it
    window.onclick = function(event) {
      if (event.target == modal) {
        modal.style.display = "none";
      }
      if (event.target.closest('.msg-btn') == innerbtn) {
        modal.style.display = "none";
        // smoothly scroll
        var el = document.getElementById("thanks");
        $('html, body').animate({
          scrollTop: (el.offsetTop - 98)
        }, 1000, "easeInOutExpo");
      }
    }
};

function createWall() {
  var wall = new Freewall("#freewall");
  wall.reset({
    selector: '.gift-cell',
    animate: true,
    cellW: w,
    cellH: h,
    onResize: function() {
      wall.refresh();
    },
    onScroll: function() {
      wall.fitWidth();
    },
    onLoad: function() {
      wall.refresh();
    }
  });
  wall.fitWidth();

  $(window).on('scroll', function() {
    wall.fitWidth();
  });
};
