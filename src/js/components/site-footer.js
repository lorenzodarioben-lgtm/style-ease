export default {
  name: 'SiteFooter',
  template: `
    <footer class="site-footer">
      <div class="footer-body">
        <p class="footer-note">
          Style Ease is a portfolio project. You can browse, fill a bag and place a demo order,
          but nothing is charged and nothing is shipped.
        </p>
        <nav class="footer-links" aria-label="Footer">
          <router-link to="/products">Shop</router-link>
          <router-link to="/wishlist">Wishlist</router-link>
          <router-link to="/orders">Receipts</router-link>
          <a href="https://unsplash.com" rel="noopener">Photography from Unsplash</a>
        </nav>
      </div>
    </footer>
  `
};
