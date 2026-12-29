from app.core.seo_keywords import SEO_META_KEYWORDS


def test_seo_meta_keywords_are_compact():
    entries = [value for value in SEO_META_KEYWORDS.split(", ") if value]
    assert entries
    assert len(entries) <= 48
    assert len(SEO_META_KEYWORDS) <= 1000


def test_robots_uses_forwarded_host(client):
    response = client.get(
        "/robots.txt",
        headers={"x-forwarded-proto": "https", "x-forwarded-host": "www.graminhub.in"},
    )
    assert response.status_code == 200
    assert "Sitemap: https://www.graminhub.in/sitemap.xml" in response.text


def test_sitemap_uses_forwarded_host(client):
    response = client.get(
        "/sitemap.xml",
        headers={"x-forwarded-proto": "https", "x-forwarded-host": "www.graminhub.in"},
    )
    assert response.status_code == 200
    assert "<loc>https://www.graminhub.in/</loc>" in response.text
    assert "<loc>https://www.graminhub.in/login</loc>" in response.text


def test_header_categories_link_targets_category_section(client):
    response = client.get("/")

    assert response.status_code == 200
    assert 'href="/#categories" data-ui-i18n="nav_categories" class="gh-nav-link hidden' in response.text
    assert 'id="categories"' in response.text
    assert 'href="/?q=cement"' not in response.text
