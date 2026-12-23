export default {
  name: 'NotFoundPage',
  template: `
    <section class="container empty-state" aria-labelledby="not-found-title">
      <h1 id="not-found-title" class="page-title">Page Not Found</h1>
      <p>The address you entered does not match a Style Ease page.</p>
      <div class="action-buttons">
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
        <router-link to="/" class="button button-outline">Go to Home</router-link>
      </div>
    </section>
  `
};
