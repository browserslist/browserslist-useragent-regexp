import { find } from '../../lib/utils.ts'
import { focusForm } from '../Form/Form.ts'

find('[data-id=skip]').addEventListener('click', () => {
  focusForm()
})
