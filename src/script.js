/*
  TC108 pages 3–4 replica logic
  - Save JSON: serialize form controls into a nested object based on dot-path names
  - Import JSON: populate form from a previously saved JSON structure
  - Basic validation hinting
*/

(function () {
    /** Serialize a form into a nested object using dot-notation in input names */
    function serializeForm(form) {
        const data = {};
        const elements = Array.from(form.elements).filter(function (el) {
            return el.name && !el.disabled && !['file', 'submit', 'button', 'reset'].includes(el.type);
        });

        elements.forEach(function (el) {
            var name = el.name;
            var value;

            if (el.type === 'checkbox') {
                // For a single checkbox, save boolean; for groups with same name, collect array
                var sameName = elements.filter(function (e) { return e.name === name; });
                if (sameName.length > 1) {
                    value = sameName.filter(function (c) { return c.checked; }).map(function (c) { return c.value || true; });
                    // avoid reprocessing others
                    if (el !== sameName[0]) return;
                    assignPath(data, name, value);
                    return;
                } else {
                    value = el.checked ? (el.value || true) : false;
                }
            } else if (el.type === 'radio') {
                if (!el.checked) return; // only the selected one
                value = el.value;
            } else {
                value = el.value;
            }

            assignPath(data, name, value);
        });

        return data;
    }

    /** Populate a form from data object using dot-notation names */
    function populateForm(form, data) {
        if (!data || typeof data !== 'object') return;
        var elements = Array.from(form.elements);
        elements.forEach(function (el) {
            if (!el.name) return;
            var value = getPath(data, el.name);
            if (typeof value === 'undefined') return;

            if (el.type === 'checkbox') {
                if (Array.isArray(value)) {
                    // group case
                    el.checked = value.indexOf(el.value || true) !== -1;
                } else {
                    el.checked = !!value && (el.value ? value === el.value : true === value);
                }
            } else if (el.type === 'radio') {
                el.checked = value === el.value;
            } else {
                el.value = value;
            }
        });
    }

    /** Assign nested value using dot path, creating objects as needed */
    function assignPath(obj, path, value) {
        var parts = path.split('.');
        var last = parts.pop();
        var cursor = obj;
        parts.forEach(function (p) {
            if (typeof cursor[p] !== 'object' || cursor[p] === null) cursor[p] = {};
            cursor = cursor[p];
        });
        cursor[last] = value;
    }

    /** Get nested value using dot path */
    function getPath(obj, path) {
        var parts = path.split('.');
        var cursor = obj;
        for (var i = 0; i < parts.length; i++) {
            if (cursor == null) return undefined;
            cursor = cursor[parts[i]];
        }
        return cursor;
    }

    /** Download helper */
    function download(filename, text) {
        var blob = new Blob([text], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    }

    var form = document.getElementById('tc108-form');
    var saveBtn = document.getElementById('saveJson');
    var importBtn = document.getElementById('importJson');
    var importFile = document.getElementById('importFile');

    // Save JSON
    saveBtn.addEventListener('click', function () {
        // Trigger HTML5 validity UI for required fields but still allow export
        if (!form.checkValidity()) {
            form.reportValidity();
        }
        var data = serializeForm(form);
        download('tc108-primary.json', JSON.stringify(data, null, 2));
    });

    // Import JSON
    importBtn.addEventListener('click', function () {
        importFile.click();
    });

    importFile.addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (evt) {
            try {
                var json = JSON.parse(String(evt.target.result || ''));
                populateForm(form, json);
            } catch (err) {
                alert('Invalid JSON file.');
            } finally {
                importFile.value = '';
            }
        };
        reader.readAsText(file);
    });

    // Prevent full submission; just validate
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (form.checkValidity()) {
            alert('Form looks valid. You can Save JSON to download your data.');
        } else {
            form.reportValidity();
        }
    });
})();


