const { createClient } = require('@supabase/supabase-js');

const GCR_URL = 'https://adpnhipmdefutkzzltbs.supabase.co';
const GCR_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let _client = null;

function getGcrDb() {
    if (!_client) _client = createClient(GCR_URL, GCR_KEY);
    return _client;
}

module.exports = getGcrDb;
