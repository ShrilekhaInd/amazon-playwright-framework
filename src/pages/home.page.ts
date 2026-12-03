import { step } from '@utils/step.decorator';
import { BasePage } from './base.page';
import { SearchResultsPage } from './search-results.page';

export class HomePage extends BasePage {
  protected readonly path = '/';
  protected readonly pageName = 'Home page';

  async waitForLoaded(): Promise<void> {
    await this.header.searchBox.waitFor({ state: 'visible' });
  }

  /** Fluent navigation: returns the page object the user lands on. */
  @step('Home: search and land on results')
  async search(term: string): Promise<SearchResultsPage> {
    await this.header.searchFor(term);
    const results = new SearchResultsPage(this.page, this.logger);
    await results.waitForLoaded();
    return results;
  }
}
