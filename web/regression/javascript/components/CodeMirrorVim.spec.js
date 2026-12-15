/////////////////////////////////////////////////////////////
//
// pgAdmin 4 - PostgreSQL Tools
//
// Copyright (C) 2013 - 2026, The pgAdmin Development Team
// This software is released under the PostgreSQL Licence
//
//////////////////////////////////////////////////////////////

import { act, render } from '@testing-library/react';

import { withTheme } from '../fake_theme';
import CodeMirror from 'sources/components/ReactCodeMirror';
import usePreferences from '../../../pgadmin/preferences/static/js/store';

describe('CodeMirror Vim mode', ()=>{
  const ThemedCM = withTheme(CodeMirror);
  let editor, cmInstance;

  const setEditorPrefs = (editorPrefs)=>{
    act(()=>{
      usePreferences.setState({
        data: Object.entries(editorPrefs).map(([name, value])=>({
          module: 'editor', name, value,
        })),
        version: Date.now(),
        isLoading: false,
        failed: false,
      });
    });
  };

  const mount = (props={})=>{
    cmInstance = render(
      <ThemedCM
        value={'select 1;\nselect 2;\nselect 3;'}
        currEditor={(obj)=>{
          editor = obj;
        }}
        {...props}
      />
    );
  };

  const rerender = (props={})=>{
    cmInstance.rerender(
      <ThemedCM
        value={'select 1;\nselect 2;\nselect 3;'}
        currEditor={(obj)=>{
          editor = obj;
        }}
        {...props}
      />
    );
  };

  const press = (key, init={})=>{
    const code = key.length == 1 ? `Key${key.toUpperCase()}` : key;
    const event = new KeyboardEvent('keydown', {
      key,
      code,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    editor.contentDOM.dispatchEvent(event);
    return event;
  };

  const statusPanel = ()=>cmInstance.container.querySelector('.cm-vim-panel');

  describe('when enabled', ()=>{
    beforeEach(()=>{
      setEditorPrefs({vim_mode: true});
      mount();
    });

    it('starts in normal mode with the mode status panel visible', ()=>{
      expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(true);
      expect(statusPanel().textContent).toContain('--NORMAL--');
    });

    it('supports motions and operators in normal mode', ()=>{
      editor.dispatch({selection: {anchor: 0}});
      press('l');
      expect(editor.state.selection.main.head).toBe(1);

      press('d');
      press('d');
      expect(editor.getValue()).toBe('select 2;\nselect 3;');
    });

    it('switches between insert, normal and visual modes', ()=>{
      press('i');
      expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(false);
      expect(statusPanel().textContent).toContain('--INSERT--');

      press('Escape');
      expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(true);
      expect(statusPanel().textContent).toContain('--NORMAL--');

      press('v');
      expect(statusPanel().textContent).toContain('--VISUAL--');
      press('l');
      expect(editor.state.selection.main.empty).toBe(false);
    });

    it('does not indent on Tab in normal mode, but does in insert mode', ()=>{
      press('Tab');
      expect(editor.getValue()).toBe('select 1;\nselect 2;\nselect 3;');

      press('i');
      press('Tab');
      expect(editor.getValue()).toBe('\tselect 1;\nselect 2;\nselect 3;');
    });

    it('lets custom keymaps handle shortcuts before Vim', ()=>{
      const handled = jest.fn((view, event)=>{
        if(event.ctrlKey && event.key == 'f') {
          event.preventDefault();
          event.stopPropagation();
          return true;
        }
        return false;
      });
      rerender({
        customKeyMap: [{
          any: handled,
        }],
      });

      press('f', {ctrlKey: true});
      expect(handled).toHaveBeenCalled();
      expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(true);
      expect(statusPanel().textContent).toContain('--NORMAL--');
    });
  });

  describe('when disabled', ()=>{
    beforeEach(()=>{
      setEditorPrefs({vim_mode: false});
      mount();
    });

    it('does not install Vim or its status panel', ()=>{
      expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(false);
      expect(statusPanel()).toBeNull();
    });
  });

  it('toggles Vim on an existing editor when the preference changes', ()=>{
    setEditorPrefs({vim_mode: false});
    mount();
    expect(statusPanel()).toBeNull();

    setEditorPrefs({vim_mode: true});
    expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(true);
    expect(statusPanel().textContent).toContain('--NORMAL--');

    setEditorPrefs({vim_mode: false});
    expect(editor.scrollDOM.classList.contains('cm-vimMode')).toBe(false);
    expect(statusPanel()).toBeNull();
  });
});
