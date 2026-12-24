// The only file a page needs to use the shared brief and Claude.
// Add <script src="/launch-command.js"></script>, then call LaunchCommand.getBrief() and so on.
// It holds no API key. It only talks to our own server.
window.LaunchCommand = (() => {
  async function call(path, method = 'GET', body) {
    let response;
    try {
      response = await fetch(`/api/${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error('The Launch Command server is not running. Start it with: npm start');
    }
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error(data.error), { fields: data.fields });
    return data;
  }

  return {
    health: () => call('health'),
    // Which pages have something made for them: { campaign, emails, landing }.
    progress: () => call('progress'),
    getBrief: () => call('brief'),
    // Send only the sections you want to change, such as { persona: {...} }.
    saveBrief: (sections) => call('brief', 'PUT', sections),
    getCampaign: () => call('campaign'),
    generateCampaign: () => call('campaign/generate', 'POST', {}),
    // New Meta or Google ads only. `part` is 'meta-ads' or 'google-ads'.
    newAds: (part, note) => call(`campaign/new/${part}`, 'POST', { note }),
    saveCampaign: (campaign) => call('campaign', 'PUT', campaign),
    restoreCampaign: () => call('campaign/restore', 'POST', {}),
    getExample: () => call('example'),
    // The Email Generator and Landing Page Generator. `id` is a template id, such as 'email-cart'.
    getDocument: (id) => call(`documents/${id}`),
    // `again` asks for something different from the last versions, and `note` says what to change.
    generateDocument: (id, inputs, { again = false, note = '' } = {}) => call(`documents/${id}/generate`, 'POST', { inputs, again, note }),
    saveDocument: (id, document) => call(`documents/${id}`, 'PUT', document),
    restoreDocument: (id) => call(`documents/${id}/restore`, 'POST', {}),
    designLandingPage: (note = '') => call('documents/landing-page/design', 'POST', { note }),
    // The user's own photos. `spot` is 'product', 'people' or 'detail', and an empty image removes one.
    getPhotos: () => call('photos'),
    savePhoto: (spot, image) => call(`photos/${spot}`, 'PUT', { image }),
    getDocumentExample: (id) => call(`documents/${id}/example`),
    getTemplates: () => call('templates'),
    getSamples: () => call('samples'),
    preview: (templateId, inputs = {}) => call('preview', 'POST', { templateId, inputs }),
    generate: (templateId, inputs = {}) => call('generate', 'POST', { templateId, inputs }),
  };
})();
