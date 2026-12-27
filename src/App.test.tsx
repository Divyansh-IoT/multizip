// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import App from './App'
import {initial} from './theme'
afterEach(()=>{
 vi.restoreAllMocks()
 cleanup()
 localStorage.clear()
})
test('storage errors leave the selected theme active',()=>{
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('storage unavailable')})
 const {container}=render(<App/>)
 fireEvent.click(screen.getByRole('button',{name:'Appearance settings'}))
 fireEvent.click(screen.getByRole('button',{name:'dark'}))
 expect(container.firstElementChild?.getAttribute('data-theme')).toBe('dark')
 expect(screen.getByRole('alert').textContent).toContain('session only')
})
test('navigation and persisted preference',()=>{
 render(<App/>)
 const nav=screen.getByRole('navigation')
 const items=nav.querySelectorAll('button')
 expect(items.length).toBe(10)
 for(const item of items){
  fireEvent.click(item)
  expect(screen.getByRole('heading',{level:1}).textContent).toBe(item.textContent)
 }
 for(const theme of ['dark','light']){
  fireEvent.click(screen.getByRole('button',{name:theme}))
  expect(initial()).toBe(theme)
 }
})
