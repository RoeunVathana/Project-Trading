// Convert a truthy invalid flag into a simple boolean result.
const invalid = (invalid) => {
    if(!invalid){
        return false
    }
    else{
        return true
    }
}


// Export the helper for middleware that needs a boolean validation result.
module.exports = invalid;

